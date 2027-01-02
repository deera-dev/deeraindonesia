import type { KoreksiStokChange, PolaBukuPotongan, StokWarnaLokasiRow } from "../produk/api";
import type { SalesByKodeMap } from "../produk/schema";
import {
  buildTargetWarna,
  KOREKSI_LOC_LABEL,
  planKoreksiStok,
  sumRejectOfSize,
} from "../produk/utils";

export type LocKey = KoreksiStokChange["location"];

export type StokRowFull = StokWarnaLokasiRow & { kode: string; size: string };

export interface BenarkanProduct {
  kode: string;
  image?: string | null;
  variants?: { size?: string | null }[] | null;
}

export interface ProduksiBatchRow {
  kode_produk: string | null;
  sizes?: { size?: string | null; warna?: { qty?: number | string | null }[] | null }[] | null;
}

export type ProducedMap = Record<string, Record<string, number>>;

export interface BenarkanStokData {
  products: BenarkanProduct[];
  stokRows: StokRowFull[];
  producedByKode: ProducedMap;
  salesByKode: Record<string, SalesByKodeMap>;
  dikirimByKode: Record<string, SalesByKodeMap>;
  returByKode: Record<string, Record<string, number>>;
  pola: PolaBukuPotongan | null;
}

export interface WarnaLokasi {
  loc: LocKey;
  from: number;
  to: number;
  berubah: boolean;
}

export interface WarnaDetailRow {
  warna: string;
  belumDibagi: boolean;
  total: number;
  totalBaru: number;
  updatedAt: string | null;
  lokasi: WarnaLokasi[];
}

export interface AmbilLokasi {
  loc: LocKey;
  total: number;
  warna: { warna: string; jumlah: number }[];
}

export interface BenarkanBase {
  id: string;
  kode: string;
  image: string | null;
  size: string;
  multiSize: boolean;
  stok: number;
  terjual: number;
  retur: number;
  dikirim: number;
  produksi: number;
  /** Cut, but rejected in finishing. */
  reject: number;
  sudahLaku: number;
  target: number;
  warna: WarnaDetailRow[];
}

export interface BenarkanItem extends BenarkanBase {
  targetWarna: Record<string, number> | null;
  pakaiPola: boolean;
  deficit: number;
  changes: KoreksiStokChange[];
  sisaKurang: number;
  hasilAkhir: number;
  hanyaGudang: boolean;
  ambil: AmbilLokasi[];
  adaBelumDibagi: boolean;
}

export interface BenarkanStokList {
  perluDibenarkan: BenarkanItem[];
  perluDicek: BenarkanBase[];
}

export const LOC_KEYS: LocKey[] = ["gudang", "cideng", "tegalgubug", "ngorder"];
export { KOREKSI_LOC_LABEL as LOC_LABEL };

export function sumStokRow(r: Partial<Record<LocKey, unknown>> | null | undefined): number {
  return LOC_KEYS.reduce((s, k) => s + (Number(r?.[k]) || 0), 0);
}

export function buildProducedMap(batches: ProduksiBatchRow[] | null | undefined): ProducedMap {
  const map: ProducedMap = {};
  for (const batch of batches ?? []) {
    const kode = batch.kode_produk;
    if (!kode) continue;
    for (const { size, warna } of batch.sizes ?? []) {
      if (!size) continue;
      const qty = (warna ?? []).reduce((s, w) => s + (Number(w.qty) || 0), 0);
      const bySize = (map[kode] ??= {});
      bySize[size] = (bySize[size] ?? 0) + qty;
    }
  }
  return map;
}

export function kodeDenganProduksi(
  producedByKode: ProducedMap | null | undefined,
  products: { kode: string }[] | null | undefined,
): string[] {
  const ada = new Set((products ?? []).map((p) => p.kode));
  return Object.entries(producedByKode ?? {})
    .filter(([kode, bySize]) => ada.has(kode) && Object.values(bySize).some((q) => q > 0))
    .map(([kode]) => kode);
}

function buildWarnaDetail(
  rows: StokWarnaLokasiRow[] | null | undefined,
  changes: KoreksiStokChange[] | null | undefined,
): WarnaDetailRow[] {
  const changeMap: Record<string, KoreksiStokChange> = {};
  for (const c of changes ?? []) changeMap[`${c.warna}|${c.location}`] = c;
  return [...(rows ?? [])]
    .sort((a, b) => {
      if (a.warna === "_") return 1;
      if (b.warna === "_") return -1;
      return String(a.warna).localeCompare(String(b.warna));
    })
    .map((r) => {
      const lokasi: WarnaLokasi[] = LOC_KEYS.map((loc) => {
        const c = changeMap[`${r.warna}|${loc}`];
        return { loc, from: Number(r[loc]) || 0, to: c ? c.to : Number(r[loc]) || 0, berubah: !!c };
      }).filter((l) => l.from > 0 || l.berubah);
      const total = sumStokRow(r);
      const totalBaru = lokasi.reduce((s, l) => s + l.to, 0);
      return {
        warna: r.warna,
        belumDibagi: r.warna === "_",
        total,
        totalBaru,
        updatedAt: r.updated_at ?? null,
        lokasi,
      };
    });
}

export function buildBenarkanStokList(
  {
    products,
    stokRows,
    producedByKode,
    salesByKode,
    dikirimByKode,
    returByKode,
    pola,
  }: BenarkanStokData,
  { hanyaGudang = false }: { hanyaGudang?: boolean } = {},
): BenarkanStokList {
  const rowsByKodeSize: Record<string, StokRowFull[]> = {};
  for (const r of stokRows ?? []) {
    (rowsByKodeSize[`${r.kode}|${r.size}`] ??= []).push(r);
  }

  const perluDibenarkan: BenarkanItem[] = [];
  const perluDicek: BenarkanBase[] = [];

  for (const p of products ?? []) {
    const sizes = [
      ...new Set((p.variants ?? []).map((v) => v.size).filter((x): x is string => !!x)),
    ];
    for (const size of sizes) {
      const produksi = producedByKode?.[p.kode]?.[size] ?? 0;
      if (produksi <= 0) continue;
      const rows = rowsByKodeSize[`${p.kode}|${size}`] ?? [];
      const stok = rows.reduce((s, r) => s + sumStokRow(r), 0);
      const terjual = salesByKode?.[p.kode]?.[size]?.total ?? 0;
      const dikirim = dikirimByKode?.[p.kode]?.[size]?.total ?? 0;
      const retur = returByKode?.[p.kode]?.[size] ?? 0;
      const sudahLaku = terjual - retur + dikirim;
      const reject = sumRejectOfSize(pola?.rejectMap, p.kode, size);
      const target = produksi - reject - sudahLaku;
      if (stok <= target) continue;

      const base: Omit<BenarkanBase, "warna"> = {
        id: `${p.kode}|${size}`,
        kode: p.kode,
        image: p.image ?? null,
        size,
        multiSize: sizes.length > 1,
        stok,
        terjual,
        retur,
        dikirim,
        produksi,
        reject,
        sudahLaku,
        target,
      };

      if (target < 0) {
        perluDicek.push({ ...base, warna: buildWarnaDetail(rows, []) });
        continue;
      }

      const deficit = stok - target;
      const targetWarna = pola ? buildTargetWarna(pola, p.kode, size) : null;
      const { changes, sisaKurang, pakaiPola } = planKoreksiStok(rows, deficit, {
        hanyaGudang,
        targetWarna,
      });
      perluDibenarkan.push({
        ...base,
        targetWarna,
        pakaiPola,
        deficit,
        changes,
        sisaKurang,
        hasilAkhir: stok - (deficit - sisaKurang),
        hanyaGudang,
        ambil: ringkasAmbil(changes),
        adaBelumDibagi: rows.some((r) => r.warna === "_" && sumStokRow(r) > 0),
        warna: buildWarnaDetail(rows, changes),
      });
    }
  }

  const bySelisih = (a: BenarkanItem, b: BenarkanItem) =>
    b.deficit - a.deficit || a.kode.localeCompare(b.kode);
  perluDibenarkan.sort(bySelisih);
  perluDicek.sort((a, b) => a.target - b.target || a.kode.localeCompare(b.kode));
  return { perluDibenarkan, perluDicek };
}

export function ringkasAmbil(changes: KoreksiStokChange[] | null | undefined): AmbilLokasi[] {
  const byLoc: Partial<Record<LocKey, AmbilLokasi>> = {};
  for (const c of changes ?? []) {
    const jumlah = (Number(c.from) || 0) - (Number(c.to) || 0);
    if (jumlah <= 0) continue;
    const l = (byLoc[c.location] ??= { loc: c.location, total: 0, warna: [] });
    l.total += jumlah;
    l.warna.push({ warna: c.warna === "_" ? "tanpa warna" : c.warna, jumlah });
  }
  return LOC_KEYS.flatMap((k) => (byLoc[k] ? [byLoc[k]] : []));
}

export function ringkasPilihan(
  items: Pick<BenarkanItem, "kode" | "deficit" | "sisaKurang" | "changes">[] | null | undefined,
) {
  const produk = new Set();
  let totalKurang = 0;
  let sisaKurang = 0;
  let bisaDiterapkan = 0;
  for (const it of items ?? []) {
    produk.add(it.kode);
    totalKurang += it.deficit - it.sisaKurang;
    sisaKurang += it.sisaKurang;
    if (it.changes.length > 0) bisaDiterapkan += 1;
  }
  return {
    produk: produk.size,
    ukuran: (items ?? []).length,
    totalKurang,
    sisaKurang,
    bisaDiterapkan,
  };
}

export const itemTitle = (item: Pick<BenarkanBase, "kode" | "size" | "multiSize">) =>
  `${item.kode}${item.multiSize ? `, ${item.size}` : ""}`;

/** What could have been sold, in words. */
export const producedText = (item: Pick<BenarkanBase, "produksi" | "reject">) =>
  `produksi ${item.produksi}${item.reject > 0 ? ` dikurangi reject ${item.reject}` : ""}`;

/** Why part of the surplus can't be taken off. */
export function shortageText({ hanyaGudang, changes, sisaKurang = 0 }: Partial<BenarkanItem>) {
  if (!hanyaGudang)
    return `Stok yang ada tidak cukup. Sisa ${sisaKurang} pcs kemungkinan salah di data lain.`;
  return changes?.length
    ? `Stok Gudang tidak cukup. Sisa ${sisaKurang} pcs ada di stok pasar, cek manual.`
    : `Stok Gudang kosong, tidak ada yang dikurangi. Selisih ${sisaKurang} pcs ada di stok pasar, cek manual.`;
}

export function fmtTanggalPendek(iso: string | null | undefined): string {
  if (!iso) return "belum pernah";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export async function mapLimit<T>(
  items: Iterable<T> | null | undefined,
  limit: number,
  fn: (item: T, index: number) => Promise<void>,
): Promise<void> {
  const list = [...(items ?? [])];
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, list.length) }, async () => {
    while (next < list.length) {
      const i = next++;
      await fn(list[i] as T, i);
    }
  });
  await Promise.all(workers);
}
