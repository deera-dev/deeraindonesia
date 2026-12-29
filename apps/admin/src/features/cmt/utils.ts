import type { SuratJalanRow, SuratJalanSpec } from "@deera/shared/lib/suratJalanPdf";
import type {
  BahanKirimItem,
  CardGroup,
  CmtJahitKirimRow,
  CmtKasbonRow,
  CmtVendor,
  JahitCardAvailable,
  KirimGroup,
  KodeGroup,
  SetoranFullItem,
} from "./schema";

type UpahRow = {
  nama_vendor?: string | null;
  harga_upah?: number | null;
  created_at?: string | null;
};

export function newBahanItem(): BahanKirimItem {
  return { nama_bahan: "", kode_bahan: "", satuan: "yard", jumlah: "" };
}

export function bisaDikirimCmt(card: { status?: string | null }): boolean {
  return card.status == null || card.status === "belum_assign";
}

export function groupCardsByKodeSizeWarna(
  cards: JahitCardAvailable[] | null | undefined,
): CardGroup[] {
  const order: string[] = [];
  const byKey: Record<string, CardGroup> = {};
  for (const c of cards ?? []) {
    const key = `${c.kode_produk}__${c.size}__${c.warna}`;
    if (!byKey[key]) {
      byKey[key] = {
        kode_produk: c.kode_produk,
        size: c.size,
        warna: c.warna,
        qty: 0,
        cardIds: [],
      };
      order.push(key);
    }
    byKey[key]!.qty += Number(c.qty) || 0;
    byKey[key]!.cardIds.push(c.id);
  }
  return order.map((k) => byKey[k]!);
}

export function kirimGroupStatus(
  rows: CmtJahitKirimRow[] | null | undefined,
): "dikirim" | "setor" | "selesai" | "batal" {
  if (!rows?.length) return "dikirim";
  if (rows.every((r) => r.status === "batal")) return "batal";
  if (rows.some((r) => r.status === "dikirim")) return "dikirim";
  if (rows.some((r) => r.status === "setor")) return "setor";
  return "selesai";
}

export function groupKirimByNo(rows: CmtJahitKirimRow[] | null | undefined): KirimGroup[] {
  const order: string[] = [];
  const byNo: Record<
    string,
    Pick<
      KirimGroup,
      | "kirimNo"
      | "namaVendor"
      | "tanggalKirim"
      | "estimasiSelesai"
      | "tanggalSetor"
      | "hargaUpah"
      | "rows"
    >
  > = {};
  for (const r of rows ?? []) {
    if (!byNo[r.kirim_no]) {
      byNo[r.kirim_no] = {
        kirimNo: r.kirim_no,
        namaVendor: r.nama_vendor,
        tanggalKirim: r.tanggal_kirim,
        estimasiSelesai: r.estimasi_selesai,
        tanggalSetor: r.tanggal_setor,
        hargaUpah: r.harga_upah,
        rows: [],
      };
      order.push(r.kirim_no);
    }
    byNo[r.kirim_no]!.rows.push(r);
  }
  return order.map((no) => {
    const g = byNo[no]!;
    const payableRows = g.rows.filter((r) => r.status !== "batal");
    return {
      ...g,
      status: kirimGroupStatus(g.rows),
      totalQtyKirim: g.rows.reduce((s, r) => s + (Number(r.qty) || 0), 0),
      totalQtySetor: g.rows.reduce((s, r) => s + (Number(r.qty_setor) || 0), 0),
      gajiCmtId: g.rows.find((r) => r.gaji_cmt_id)?.gaji_cmt_id ?? null,
      dibayarLangsung: payableRows.length > 0 && payableRows.every((r) => r.dibayar_langsung),
      dibayarLangsungJumlah:
        payableRows.find((r) => r.dibayar_langsung_jumlah != null)?.dibayar_langsung_jumlah ?? null,
      dibayarLangsungAt:
        payableRows.find((r) => r.dibayar_langsung_at)?.dibayar_langsung_at ?? null,
    };
  });
}

export function calcTotalBersihKirim(
  group: KirimGroup | null | undefined,
  kasbonOutstanding = 0,
): { totalModal: number; kasbonDipakai: number; totalBersih: number } {
  const totalModal = calcTotalUpahKirim(group);
  const kasbonDipakai = Math.min(totalModal, Math.max(0, kasbonOutstanding));
  return { totalModal, kasbonDipakai, totalBersih: totalModal - kasbonDipakai };
}

export function calcKasbonOutstandingByVendor(
  kasbonRows: CmtKasbonRow[] | null | undefined,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of kasbonRows ?? []) {
    if (k.status === "lunas") continue;
    out[k.nama_vendor] = (out[k.nama_vendor] ?? 0) + (Number(k.sisa) || 0);
  }
  return out;
}

export function isKirimDibayar(
  group: Pick<KirimGroup, "dibayarLangsung" | "gajiCmtId">,
  finalizedGajiCmtIds?: Set<string> | null,
): boolean {
  if (group.dibayarLangsung) return true;
  if (group.gajiCmtId && finalizedGajiCmtIds?.has(group.gajiCmtId)) return true;
  return false;
}

export function calcTotalUpahSetoranFull(
  items: SetoranFullItem[] | null | undefined,
  hargaUpah: number | string | null | undefined,
): number {
  const totalQty = (items ?? []).reduce((s, it) => s + (Number(it.qty) || 0), 0);
  return totalQty * (Number(hargaUpah) || 0);
}

export function calcTotalUpahKirim(group: KirimGroup | null | undefined): number {
  const totalQty = (group?.rows ?? []).reduce((s, r) => s + (Number(r.qty_setor ?? r.qty) || 0), 0);
  return totalQty * (Number(group?.hargaUpah) || 0);
}

export function buildSuratJalanCmtName(
  namaVendor: string | null | undefined,
  kodeGroups: Array<{ kode?: string | null }> | null | undefined,
): string {
  const kodeList = (kodeGroups ?? [])
    .map((kg) => kg.kode)
    .filter(Boolean)
    .join(", ");
  const label = ["CMT", namaVendor].filter(Boolean).join(" ");
  const parts = [label, kodeList].filter(Boolean);
  return `${parts.join(" - ")} - Deera Indonesia`;
}

export function groupRowsByKode<
  R extends Pick<CmtJahitKirimRow, "kode_produk" | "qty"> = CmtJahitKirimRow,
>(rows: R[] | null | undefined): KodeGroup<R>[] {
  const order: string[] = [];
  const byKode: Record<string, KodeGroup<R>> = {};
  for (const r of rows ?? []) {
    if (!byKode[r.kode_produk]) {
      byKode[r.kode_produk] = {
        kode: r.kode_produk,
        rows: [],
        totalQty: 0,
      };
      order.push(r.kode_produk);
    }
    byKode[r.kode_produk]!.rows.push(r);
    byKode[r.kode_produk]!.totalQty += Number(r.qty) || 0;
  }
  return order.map((k) => byKode[k]!);
}

export function buildInvoiceCmtName(
  namaVendor: string | null | undefined,
  kodeGroups: Array<{ kode?: string | null }> | null | undefined,
): string {
  return `Invoice ${buildSuratJalanCmtName(namaVendor, kodeGroups)}`;
}

export function buildInvoiceCmt(
  group: KirimGroup | null | undefined,
  kasbonRows: CmtKasbonRow[] | null | undefined = [],
  { dibayar = false }: { dibayar?: boolean } = {},
) {
  const hargaUpah = Number(group?.hargaUpah) || 0;
  const lines = (group?.rows ?? [])
    .filter((r) => r.status !== "batal")
    .map((r) => {
      const sudahSetor = r.qty_setor != null;
      const qty = Number(sudahSetor ? r.qty_setor : r.qty) || 0;
      return {
        id: r.id,
        kode_produk: r.kode_produk,
        size: r.size,
        warna: r.warna,
        qty,
        sudahSetor,
        subtotal: qty * hargaUpah,
      };
    });
  const totalQty = lines.reduce((s, l) => s + l.qty, 0);
  const totalModal = totalQty * hargaUpah;

  const vendorKasbon = (kasbonRows ?? []).filter((k) => k.nama_vendor === group?.namaVendor);
  const sisaKasbonSekarang = vendorKasbon
    .filter((k) => k.status !== "lunas")
    .reduce((s, k) => s + (Number(k.sisa) || 0), 0);

  const kasbonDipakai = dibayar
    ? vendorKasbon
        .flatMap((k) => k.riwayat_potongan ?? [])
        .filter((p) => p.kirim_no === group?.kirimNo)
        .reduce((s, p) => s + (Number(p.jumlah) || 0), 0)
    : Math.min(totalModal, Math.max(0, sisaKasbonSekarang));

  return {
    lines,
    hargaUpah,
    totalQty,
    totalModal,
    kasbonDipakai,
    totalTransfer: totalModal - kasbonDipakai,
    sisaKasbonSetelah: dibayar
      ? sisaKasbonSekarang
      : Math.max(0, sisaKasbonSekarang - kasbonDipakai),
    adaPerkiraan: lines.some((l) => !l.sudahSetor),
    dibayar,
    tanggalBayar: dibayar ? (group?.dibayarLangsungAt ?? null) : null,
  };
}

function vendorKey(nama: string | null | undefined): string {
  return (nama ?? "").trim().toLowerCase();
}

export function mergeCmtVendors(
  savedRows: Array<{ nama?: string | null; lokasi?: string | null }> | null | undefined,
  names: Array<string | null | undefined> | null | undefined,
  upahRows: UpahRow[] = [],
): CmtVendor[] {
  const byKey = new Map<string, Omit<CmtVendor, "upahTerakhir">>();
  for (const v of savedRows ?? []) {
    const nama = v.nama?.trim();
    if (!nama) continue;
    byKey.set(vendorKey(nama), { nama, lokasi: v.lokasi || null });
  }
  for (const n of names ?? []) {
    const nama = n?.trim();
    if (!nama || byKey.has(vendorKey(nama))) continue;
    byKey.set(vendorKey(nama), { nama, lokasi: null });
  }
  const upahByKey = latestUpahByVendor(upahRows);
  return [...byKey.values()]
    .map((v) => ({ ...v, upahTerakhir: upahByKey.get(vendorKey(v.nama)) ?? null }))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}

export function latestUpahByVendor(rows: UpahRow[] | null | undefined): Map<string, number> {
  const latest = new Map<string, { upah: number; at: string }>();
  for (const r of rows ?? []) {
    const upah = Number(r.harga_upah) || 0;
    const key = vendorKey(r.nama_vendor);
    if (!key || upah <= 0) continue;
    const prev = latest.get(key);
    if (!prev || (r.created_at ?? "") > prev.at) latest.set(key, { upah, at: r.created_at ?? "" });
  }
  return new Map([...latest].map(([k, v]) => [k, v.upah]));
}

export function findCmtVendor(
  vendors: CmtVendor[] | null | undefined,
  nama: string | null | undefined,
): CmtVendor | null {
  const key = vendorKey(nama);
  if (!key) return null;
  return (vendors ?? []).find((v) => vendorKey(v.nama) === key) ?? null;
}

export function nextUpahDariVendor(
  state: { hargaUpah: string; otomatis: boolean },
  vendor: Pick<CmtVendor, "upahTerakhir"> | null | undefined,
): { hargaUpah: string; otomatis: boolean } {
  const upah = vendor?.upahTerakhir;
  if (upah && (state.hargaUpah === "" || state.otomatis)) {
    return { hargaUpah: String(upah), otomatis: true };
  }
  if (!upah && state.otomatis) return { hargaUpah: "", otomatis: false };
  return state;
}

function fmtTanggalPanjang(iso: string | Date | null | undefined): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function buildSuratJalanCmtSpec(
  group: Pick<KirimGroup, "kirimNo" | "namaVendor" | "tanggalKirim"> & {
    estimasiSelesai?: string | null;
    rows: CmtJahitKirimRow[] | null | undefined;
  },
): SuratJalanSpec & { totalQty: number } {
  const kodeGroups = groupRowsByKode(group.rows);
  const rows: SuratJalanRow[] = [];
  for (const kg of kodeGroups) {
    rows.push({ group: kg.kode, right: `${kg.totalQty} pcs` });
    for (const r of kg.rows) {
      rows.push({
        cells: {
          size: `    ${String(r.size ?? "").toUpperCase()}`,
          warna: r.warna && r.warna !== "_" ? String(r.warna).toUpperCase() : "—",
          qty: String(Number(r.qty) || 0),
        },
      });
    }
  }
  const totalQty = kodeGroups.reduce((s, kg) => s + kg.totalQty, 0);
  const catatan = group.rows?.[0]?.catatan;
  return {
    no: group.kirimNo,
    subtitle: `Potongan ke CMT · ${group.kirimNo}`,
    boxes: [
      { title: "VENDOR (PENERIMA)", lines: [group.namaVendor || "-"] },
      {
        title: "TANGGAL KIRIM",
        lines: [
          fmtTanggalPanjang(group.tanggalKirim),
          group.estimasiSelesai
            ? `Estimasi selesai: ${fmtTanggalPanjang(group.estimasiSelesai)}`
            : null,
        ],
      },
    ],
    note: catatan ? { title: "KETERANGAN", text: catatan } : null,
    columns: [
      { key: "size", label: "KODE / UKURAN", w: 90, totalLabel: true },
      { key: "warna", label: "WARNA", w: 60, style: "muted" },
      { key: "qty", label: "JUMLAH", w: 30, align: "right", style: "bold" },
    ],
    qtyKey: "qty",
    rows,
    total: { label: "TOTAL", value: `${totalQty} pcs` },
    signatures: [
      { title: "Pengirim", name: "DEERA INDONESIA" },
      { title: "Penerima", name: String(group.namaVendor ?? "").toUpperCase() },
    ],
    totalQty,
  };
}

export function fmtRp(n: number | string | null | undefined): string {
  return `Rp ${(Number(n) || 0).toLocaleString("id-ID")}`;
}

export function buildInvoiceCmtSpec(
  group: Pick<KirimGroup, "kirimNo" | "namaVendor" | "tanggalKirim" | "tanggalSetor"> & {
    rows: CmtJahitKirimRow[] | null | undefined;
  },
  inv: ReturnType<typeof buildInvoiceCmt>,
  today: Date = new Date(),
): SuratJalanSpec {
  const invoiceNo = `INV-${group.kirimNo}`;
  const rows: SuratJalanRow[] = [];
  for (const kg of groupRowsByKode(inv.lines)) {
    rows.push({
      group: kg.kode,
      right: fmtRp(kg.totalQty * inv.hargaUpah),
      extra: { qty: `${kg.totalQty} pcs` },
    });
    for (const r of kg.rows) {
      rows.push({
        cells: {
          size: `    ${String(r.size ?? "").toUpperCase()}`,
          warna: r.warna && r.warna !== "_" ? String(r.warna).toUpperCase() : "—",
          qty: `${r.qty}${r.sudahSetor ? "" : "*"}`,
          subtotal: fmtRp(r.subtotal),
        },
      });
    }
  }
  const catatan = group.rows?.[0]?.catatan;
  return {
    no: invoiceNo,
    title: "INVOICE",
    subtitle: `Upah CMT Jahit · ${invoiceNo}`,
    badge: inv.dibayar
      ? {
          label: `LUNAS${inv.tanggalBayar ? ` · ${fmtTanggalPanjang(inv.tanggalBayar)}` : ""}`,
          tone: "approved",
        }
      : { label: "BELUM DIBAYAR", tone: "pending" },
    boxes: [
      {
        title: "KEPADA (VENDOR CMT)",
        lines: [group.namaVendor || "-", `No. kirim: ${group.kirimNo}`],
      },
      {
        title: "TANGGAL",
        lines: [
          ["Invoice", fmtTanggalPanjang(today)],
          ["Kirim", fmtTanggalPanjang(group.tanggalKirim)],
          group.tanggalSetor ? ["Setor", fmtTanggalPanjang(group.tanggalSetor)] : null,
        ],
      },
    ],
    note: catatan ? { title: "KETERANGAN", text: catatan } : null,
    columns: [
      { key: "size", label: "KODE / UKURAN", w: 70, totalLabel: true },
      { key: "warna", label: "WARNA", w: 45, style: "muted" },
      { key: "qty", label: "QTY", w: 25, align: "right", style: "bold" },
      { key: "subtotal", label: "SUBTOTAL", w: 40, align: "right" },
    ],
    qtyKey: "subtotal",
    rows,
    total: {
      label: `TOTAL UPAH (${inv.totalQty} pcs × ${fmtRp(inv.hargaUpah)})`,
      value: fmtRp(inv.totalModal),
    },
    summary: [
      ...(inv.kasbonDipakai > 0
        ? [
            {
              label: "Sudah dibayar",
              value: `-${fmtRp(inv.kasbonDipakai)}`,
              tone: "minus" as const,
            },
          ]
        : []),
      {
        label: inv.dibayar ? "Total ditransfer" : "Total akan ditransfer",
        value: fmtRp(inv.totalTransfer),
        tone: "strong",
      },
    ],
    footnotes: [
      inv.adaPerkiraan ? "* Belum disetor, memakai jumlah kirim (perkiraan)." : "",
      inv.sisaKasbonSetelah > 0
        ? `Sisa sudah dibayar: ${fmtRp(inv.sisaKasbonSetelah)} (dipotong di invoice berikutnya)`
        : "",
    ].filter(Boolean),
    signatures: [{ title: "Hormat kami", name: "DEERA INDONESIA" }],
  };
}

export type CmtTab = "vendor" | "bayar" | "selesai" | "full";

/** Which tab a shipment sits in: what still has to happen decides it. */
export function tabOfGroup(group: Pick<KirimGroup, "status">, dibayar: boolean): CmtTab {
  if (group.status === "dikirim") return "vendor";
  return group.status === "batal" || dibayar ? "selesai" : "bayar";
}

/** Days past the promised date; 0 on the day itself, null before it or without a date. */
export function daysLate(estimasi: string | null | undefined, today: string): number | null {
  if (!estimasi || estimasi > today) return null;
  return Math.round((Date.parse(today) - Date.parse(estimasi)) / 86_400_000);
}

export function sortByDue(groups: KirimGroup[]): KirimGroup[] {
  return [...groups].sort((a, b) =>
    (a.estimasiSelesai || "9999").localeCompare(b.estimasiSelesai || "9999"),
  );
}

/** Vendors used last come first, the rest keep their order. */
export function vendorsByRecent(vendors: CmtVendor[], recent: string[]): CmtVendor[] {
  const rank = new Map<string, number>();
  for (const name of recent) {
    const key = vendorKey(name);
    if (!rank.has(key)) rank.set(key, rank.size);
  }
  const of = (v: CmtVendor) => rank.get(vendorKey(v.nama)) ?? rank.size;
  return [...vendors].sort((a, b) => of(a) - of(b));
}

export function fmtTanggal(iso: string | null | undefined): string {
  if (!iso) return "-";
  return new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

export const namaWarna = (warna: string | null | undefined): string =>
  !warna || warna === "_" ? "Tanpa warna" : warna;

type HeldCard = Pick<JahitCardAvailable, "id" | "kode_produk" | "qty" | "status"> & {
  karyawan_nama?: string | null;
};

export interface CutKode {
  kode: string;
  /** Pieces nobody holds yet. */
  free: number;
  /** Pieces an own tailor already took along. */
  held: number;
}

/** Codes with pieces that can go to a vendor, newest card first. */
export function kodeDenganPotongan(cards: HeldCard[]): CutKode[] {
  const byKode = new Map<string, CutKode>();
  for (const c of cards) {
    if (!bisaDikirimCmt(c)) continue;
    const kept = byKode.get(c.kode_produk) ?? { kode: c.kode_produk, free: 0, held: 0 };
    kept[c.karyawan_nama ? "held" : "free"] += Number(c.qty) || 0;
    byKode.set(c.kode_produk, kept);
  }
  return [...byKode.values()];
}

/** Card id to the own tailor who already holds it. */
export function kartuDiPenjahit(cards: HeldCard[]): Map<string, string> {
  return new Map(
    cards.flatMap((c) => (bisaDikirimCmt(c) && c.karyawan_nama ? [[c.id, c.karyawan_nama]] : [])),
  );
}
