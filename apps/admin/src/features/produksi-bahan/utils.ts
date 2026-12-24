import type { SuratJalanSpec } from "@deera/shared/lib/suratJalanPdf";
import type { BahanItemRow, StatusBayar, TagihanGroup } from "./schema";

export function fmtRp(n: number | string | null | undefined): string {
  return `Rp ${(Number(n) || 0).toLocaleString("id-ID")}`;
}

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function fmtDateShort(d: string | null | undefined): string {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function addFourMonths(dateStr: string): string {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + 4);
  return d.toISOString().split("T")[0]!;
}

export function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(dateStr).getTime() - today.getTime()) / 86400000);
}

export const inputCls =
  "w-full px-3 py-2.5 bg-skin-input border border-skin-bdr text-skin-text text-sm focus:outline-none focus:border-skin-accent transition";

export const labelCls =
  "block text-xs font-editorial tracking-[0.15em] uppercase text-skin-text3 mb-1";

export const TABS = [
  { key: "pembelian", label: "Pembelian" },
  { key: "pinjam", label: "Pinjam" },
  { key: "stok", label: "Stok Bahan" },
];

export function fmtBulan(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const [y, m] = dateStr.split("-");
  const names = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  return `${names[Number(m) - 1]} ${y}`;
}

export function fmtTanggalLengkap(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function hargaSatuanEfektif(r: Partial<BahanItemRow> | null | undefined): number {
  if (r?.harga_satuan != null) return r.harga_satuan;
  const jumlah = Number(r?.jumlah) || 0;
  if (!jumlah) return 0;
  return Math.round((Number(r?.total_harga) || 0) / jumlah);
}

export function groupTagihanPerBulan(
  items: BahanItemRow[],
  status: StatusBayar = "belum",
): TagihanGroup[] {
  const filtered = items.filter((r) => r.status_bayar === status && r.jatuh_tempo);
  const map: Record<string, TagihanGroup> = {};
  for (const r of filtered) {
    const bulanKey = r.jatuh_tempo!.slice(0, 7);
    if (!map[bulanKey]) map[bulanKey] = { bulan: bulanKey, total: 0, items: [] };
    map[bulanKey]!.total += r.total_harga ?? 0;
    map[bulanKey]!.items.push(r);
  }
  return Object.values(map).sort((a, b) => a.bulan.localeCompare(b.bulan));
}

export function generateTagihanWA(groups: TagihanGroup[]): string {
  if (!groups.length) return "Tidak ada tagihan yang belum lunas.";
  const sep = "━━━━━━━━━━━━━━━━━━━";
  const fmtRpWA = (n: number) => `Rp ${Number(n).toLocaleString("id-ID")}`;

  const lines: string[] = [];
  lines.push("*🧾 TAGIHAN BAHAN BAKU — DEERA*");
  lines.push(sep);
  lines.push("");

  for (const g of groups) {
    lines.push(`*📅 Jatuh Tempo: ${fmtBulan(`${g.bulan}-01`)}*`);
    for (const r of g.items) {
      lines.push(`  • ${r.nama_bahan}${r.motif ? ` / ${r.motif}` : ""}`);
      lines.push(
        `    Beli: ${fmtTanggalLengkap(r.tanggal)} · Tempo: ${fmtTanggalLengkap(r.jatuh_tempo)}`,
      );
      lines.push(`    ${fmtRpWA(hargaSatuanEfektif(r))}/${r.satuan} × ${r.jumlah} ${r.satuan}`);
      lines.push(`    *${fmtRpWA(r.total_harga)}*`);
    }
    lines.push(`  ${sep}`);
    lines.push(`  *Total ${fmtBulan(`${g.bulan}-01`)}: ${fmtRpWA(g.total)}*`);
    lines.push("");
  }

  const grandTotal = groups.reduce((s, g) => s + g.total, 0);
  lines.push(sep);
  lines.push(`*TOTAL SEMUA TAGIHAN: ${fmtRpWA(grandTotal)}*`);
  lines.push("");
  lines.push("_Deera Indonesia_");
  return lines.join("\n");
}

export function filterBahanItems(
  items: BahanItemRow[],
  filterStatus: StatusBayar | "semua",
  search: string,
): BahanItemRow[] {
  const q = search.toLowerCase();
  return items.filter((item) => {
    const matchStatus = filterStatus === "semua" || item.status_bayar === filterStatus;
    const matchSearch =
      !q ||
      (item.nama_bahan ?? "").toLowerCase().includes(q) ||
      (item.kode_bahan ?? "").toLowerCase().includes(q) ||
      (item.nama_pemberi ?? "").toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });
}

export function sumBelumLunas(items: BahanItemRow[]): number {
  return items
    .filter((r) => r.status_bayar === "belum")
    .reduce((s, r) => s + (r.total_harga ?? 0), 0);
}

export function findRelatedPinjamRows(
  items: BahanItemRow[],
  clicked: BahanItemRow,
): BahanItemRow[] {
  const related = items.filter((r) => r.nama_pemberi === clicked.nama_pemberi);
  return related.length > 0 ? related : [clicked];
}

export function suratJalanPinjamNo(items: BahanItemRow[] | null | undefined): string {
  const rep: Partial<BahanItemRow> = items?.[0] ?? {};
  return `SJ-${(rep.tanggal ?? "").replace(/-/g, "")}-${String(rep.id ?? "")
    .slice(-4)
    .toUpperCase()}`;
}

export function buildSuratJalanPinjamSpec(
  items: BahanItemRow[] | null | undefined,
): SuratJalanSpec & { fileName: string } {
  const rep: Partial<BahanItemRow> = items?.[0] ?? {};
  const no = suratJalanPinjamNo(items);
  const total = (items ?? []).reduce((s, i) => s + (Number(i.total_harga) || 0), 0);
  const pemberi = (rep.nama_pemberi || "—").toUpperCase();
  const penerima = (rep.nama_peminjam || "—").toUpperCase();
  return {
    no,
    subtitle: `Pinjam Bahan · ${no}`,
    boxes: [
      { title: "PEMBERI", lines: [pemberi, `Tanggal: ${fmtDate(rep.tanggal)}`] },
      { title: "PENERIMA", lines: [penerima] },
    ],
    note: rep.catatan ? { title: "CATATAN", text: rep.catatan } : null,
    columns: [
      { key: "no", label: "NO", w: 12, align: "center", style: "muted" },
      { key: "nama", label: "NAMA BAHAN", w: 58, style: "bold", totalLabel: true },
      { key: "kode", label: "KODE", w: 28, style: "muted" },
      { key: "jumlah", label: "JUMLAH", w: 22, align: "center" },
      { key: "harga", label: "HARGA", w: 30, align: "right" },
      { key: "total", label: "TOTAL", w: 30, align: "right", style: "bold" },
    ],
    qtyKey: "total",
    rows: (items ?? []).map((it, i) => ({
      cells: {
        no: i + 1,
        nama: String(it.nama_bahan ?? "").toUpperCase(),
        kode: it.kode_bahan || "-",
        jumlah: String(Number(it.jumlah) || 0),
        harga: fmtRp(it.harga_satuan),
        total: fmtRp(it.total_harga),
      },
    })),
    total: { label: "TOTAL KESELURUHAN", value: fmtRp(total) },
    remark: "Dokumen ini sah tanpa tanda tangan basah apabila ditandatangani secara digital.",
    signatures: [
      { title: "Pemberi", name: pemberi },
      { title: "Penerima", name: penerima },
    ],
    fileName: `${no}.pdf`,
  };
}
