import { localDateStr } from "@deera/shared/lib/bepUtils";
import { formatHarga } from "@deera/shared/lib/constants";
import type { KeuanganItem, KeuanganRow, KeuanganSale, KeuanganSummary, WeekRow } from "./schema";

export function effectiveQty(item: KeuanganItem): number {
  if (Array.isArray(item.warna) && item.warna.length > 0) {
    return item.warna.reduce((s, w) => s + (w.qty ?? 0), 0);
  }
  return item.qty ?? 0;
}

export function itemProfit(item: KeuanganItem): number {
  return Math.round(((item.harga ?? 0) - (item.hpp ?? 0)) * effectiveQty(item));
}

function itemHpp(item: KeuanganItem): number {
  return Math.round((item.hpp ?? 0) * effectiveQty(item));
}

function saleProfit(sale: KeuanganSale): number {
  return (sale.items ?? []).reduce((s, item) => s + itemProfit(item), 0);
}

function saleDate(sale: KeuanganSale): string {
  return sale.date ?? sale.created_at?.split("T")[0] ?? "";
}

export function summarize(sales: KeuanganSale[]): KeuanganSummary {
  const real = sales.filter((s) => s.type !== "retur");
  const retur = sales.filter((s) => s.type === "retur");
  const omset = real.reduce((s, t) => s + (t.total ?? 0), 0);
  const keuntungan = real.reduce((s, t) => s + saleProfit(t), 0);
  return {
    omset,
    modal: real.reduce((s, t) => s + (t.items ?? []).reduce((ss, i) => ss + itemHpp(i), 0), 0),
    keuntungan,
    totalDiskon: real.reduce((s, t) => s + (t.discount ?? 0), 0),
    totalRetur: retur.reduce((s, t) => s + (t.total ?? 0), 0),
    marginPct: omset > 0 ? Math.round((keuntungan / omset) * 100) : 0,
    transaksi: real.length,
    returCount: retur.length,
  };
}

function addSale(row: KeuanganRow, sale: KeuanganSale) {
  const sign = sale.type === "retur" ? -1 : 1;
  row.omset += sign * (sale.total ?? 0);
  row.keuntungan += sign * saleProfit(sale);
  row.count += 1;
}

export function buildDailyData(sales: KeuanganSale[]): [string, KeuanganRow][] {
  const byDay: Record<string, KeuanganRow> = {};
  for (const t of sales) {
    const d = saleDate(t) || "—";
    byDay[d] ??= { omset: 0, keuntungan: 0, count: 0 };
    addSale(byDay[d], t);
  }
  return Object.entries(byDay).sort(([a], [b]) => b.localeCompare(a));
}

export function isoWeekKey(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00`);
  const day = d.getDay() === 0 ? 7 : d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() - day + 1);
  const sunday = new Date(d);
  sunday.setDate(d.getDate() - day + 7);
  return {
    key: localDateStr(monday),
    label: `${monday.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} – ${sunday.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`,
  };
}

export function buildWeeklyData(sales: KeuanganSale[]): WeekRow[] {
  const byWeek: Record<string, WeekRow> = {};
  for (const t of sales) {
    const dateStr = saleDate(t);
    if (!dateStr) continue;
    const { key, label } = isoWeekKey(dateStr);
    byWeek[key] ??= { key, label, omset: 0, keuntungan: 0, count: 0 };
    addSale(byWeek[key], t);
  }
  return Object.values(byWeek).sort((a, b) => b.key.localeCompare(a.key));
}

export function weekStats(weeks: WeekRow[]) {
  return {
    rataMingguan:
      weeks.length > 0 ? Math.round(weeks.reduce((s, w) => s + w.omset, 0) / weeks.length) : 0,
    bestWeek: weeks.length > 0 ? weeks.reduce((a, b) => (b.omset > a.omset ? b : a)) : null,
  };
}

export function fmtSigned(n: number | null | undefined): string {
  const v = Math.round(n ?? 0);
  return (v < 0 ? "-" : "") + formatHarga(Math.abs(v));
}

export function buildShareText(summary: KeuanganSummary, weeks: WeekRow[]): string {
  const lines = [
    "📊 Laporan Keuangan Deera",
    `💰 Omset: Rp ${formatHarga(summary.omset)}`,
    `✅ Keuntungan: Rp ${formatHarga(summary.keuntungan)} (${summary.marginPct}%)`,
    `🛒 Transaksi: ${summary.transaksi}`,
  ];
  if (weeks.length >= 2) {
    const rata = Math.round(weeks.reduce((s, w) => s + w.omset, 0) / weeks.length);
    lines.push(`📅 Rata-rata/minggu: Rp ${formatHarga(rata)}`);
  }
  if (summary.totalRetur > 0) lines.push(`↩ Retur: Rp ${formatHarga(summary.totalRetur)}`);
  return lines.join("\n");
}
