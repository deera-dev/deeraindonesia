import { buildTargetWarna, KOREKSI_LOC_LABEL, planKoreksiStok } from "../produk/utils";

export const LOC_KEYS = ["gudang", "cideng", "tegalgubug", "ngorder"];
export { KOREKSI_LOC_LABEL as LOC_LABEL };

export function sumStokRow(r) {
  return LOC_KEYS.reduce((s, k) => s + (Number(r?.[k]) || 0), 0);
}

export function buildProducedMap(batches) {
  const map = {};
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

export function kodeDenganProduksi(producedByKode, products) {
  const ada = new Set((products ?? []).map((p) => p.kode));
  return Object.entries(producedByKode ?? {})
    .filter(([kode, bySize]) => ada.has(kode) && Object.values(bySize).some((q) => q > 0))
    .map(([kode]) => kode);
}

function buildWarnaDetail(rows, changes) {
  const changeMap = {};
  for (const c of changes ?? []) changeMap[`${c.warna}|${c.location}`] = c;
  return [...(rows ?? [])]
    .sort((a, b) => {
      if (a.warna === "_") return 1;
      if (b.warna === "_") return -1;
      return String(a.warna).localeCompare(String(b.warna));
    })
    .map((r) => {
      const lokasi = LOC_KEYS.map((loc) => {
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
  { products, stokRows, producedByKode, salesByKode, dikirimByKode, returByKode, pola },
  { hanyaGudang = false } = {},
) {
  const rowsByKodeSize = {};
  for (const r of stokRows ?? []) {
    (rowsByKodeSize[`${r.kode}|${r.size}`] ??= []).push(r);
  }

  const perluDibenarkan = [];
  const perluDicek = [];

  for (const p of products ?? []) {
    const sizes = [...new Set((p.variants ?? []).map((v) => v.size).filter(Boolean))];
    for (const size of sizes) {
      const produksi = producedByKode?.[p.kode]?.[size] ?? 0;
      if (produksi <= 0) continue;
      const rows = rowsByKodeSize[`${p.kode}|${size}`] ?? [];
      const stok = rows.reduce((s, r) => s + sumStokRow(r), 0);
      const terjual = salesByKode?.[p.kode]?.[size]?.total ?? 0;
      const dikirim = dikirimByKode?.[p.kode]?.[size]?.total ?? 0;
      const retur = returByKode?.[p.kode]?.[size] ?? 0;
      const sudahLaku = terjual - retur + dikirim;
      if (stok + sudahLaku <= produksi) continue;

      const target = produksi - sudahLaku;
      const base = {
        id: `${p.kode}|${size}`,
        kode: p.kode,
        nama: p.nama ?? "",
        image: p.image ?? null,
        size,
        multiSize: sizes.length > 1,
        stok,
        terjual,
        retur,
        dikirim,
        produksi,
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

  const bySelisih = (a, b) => b.deficit - a.deficit || a.kode.localeCompare(b.kode);
  perluDibenarkan.sort(bySelisih);
  perluDicek.sort((a, b) => a.target - b.target || a.kode.localeCompare(b.kode));
  return { perluDibenarkan, perluDicek };
}

export function ringkasAmbil(changes) {
  const byLoc = {};
  for (const c of changes ?? []) {
    const jumlah = (Number(c.from) || 0) - (Number(c.to) || 0);
    if (jumlah <= 0) continue;
    const l = (byLoc[c.location] ??= { loc: c.location, total: 0, warna: [] });
    l.total += jumlah;
    l.warna.push({ warna: c.warna === "_" ? "tanpa warna" : c.warna, jumlah });
  }
  return LOC_KEYS.filter((k) => byLoc[k]).map((k) => byLoc[k]);
}

export function ringkasPilihan(items) {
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

export function fmtTanggalPendek(iso) {
  if (!iso) return "belum pernah";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export async function mapLimit(items, limit, fn) {
  const list = [...(items ?? [])];
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, list.length) }, async () => {
    while (next < list.length) {
      const i = next++;
      await fn(list[i], i);
    }
  });
  await Promise.all(workers);
}
