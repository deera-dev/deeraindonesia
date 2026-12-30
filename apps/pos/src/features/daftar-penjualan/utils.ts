import { type Period, periodRange } from "@deera/shared/components/aurum";
import type { LocalSale } from "../../lib/db";
import { returGroupOf } from "../../shared/lib/returUtils";
import { effectiveQty } from "../../shared/lib/salesUtils";
import type { SaleView } from "./schema";

export function salePcs(sale: Pick<LocalSale, "items">): number {
  return (sale.items ?? []).reduce((s, item) => s + (effectiveQty(item) ?? 0), 0);
}

export function saleCodes(sale: Pick<LocalSale, "items">): string[] {
  return [...new Set((sale.items ?? []).map((i) => i.kode).filter(Boolean))];
}

/** What sets a sale apart from a normal one. */
export function saleFlags(sale: LocalSale, view: SaleView = sale, note?: string | null): string[] {
  return [
    sale.type === "retur" && (returGroupOf(sale) ? "Retur gabungan" : "Retur"),
    sale.status === "pending" && "Belum kirim",
    view.retur_info && `Diretur ${view.retur_info.pcs} pcs`,
    note,
  ].filter((f): f is string => !!f);
}

/** Something is left to give back. */
export const canRetur = (sale: LocalSale, view: SaleView = sale): boolean =>
  sale.type !== "retur" && salePcs(view) > 0;

export function searchSales(sales: LocalSale[], search: string): LocalSale[] {
  const q = search.trim().toLowerCase();
  if (!q) return sales;
  return sales.filter(
    (s) =>
      (s.buyer_name ?? "").toLowerCase().includes(q) ||
      saleCodes(s).some((kode) => kode.toLowerCase().includes(q)),
  );
}

export interface SaleDay {
  date: string;
  sales: LocalSale[];
}

export function groupByDay(sales: LocalSale[]): SaleDay[] {
  const days = new Map<string, LocalSale[]>();
  for (const s of sales) {
    const day = days.get(s.date);
    if (day) day.push(s);
    else days.set(s.date, [s]);
  }
  return [...days].map(([date, list]) => ({ date, sales: list }));
}

const WIDER_LABEL = { "7-hari": "7 hari", "bulan-ini": "bulan ini" } as const;

export function widerPeriod(
  period: Period,
  today: Date = new Date(),
): { period: Period; label: string } | null {
  if (period.preset === "pilih") return null;
  for (const preset of ["7-hari", "bulan-ini"] as const) {
    const next = periodRange(preset, today);
    if (next.from < period.from) return { period: next, label: WIDER_LABEL[preset] };
  }
  return null;
}

export function salesSummary(sales: LocalSale[]) {
  const real = sales.filter((s) => s.type !== "retur");
  return {
    count: real.length,
    pcs: real.reduce((s, t) => s + salePcs(t), 0),
    omset: real.reduce((s, t) => s + (t.total ?? 0), 0),
    pending: sales.filter((s) => s.status === "pending").length,
  };
}

export const EDIT_REASONS = ["Salah harga", "Salah jumlah", "Ganti barang", "Nama pembeli"];

const reasonParts = (note: string) =>
  note
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

export function pickedReasons(note: string): string[] {
  const parts = reasonParts(note);
  return EDIT_REASONS.filter((r) => parts.includes(r));
}

export function toggleReason(note: string, reason: string): string {
  const parts = reasonParts(note);
  return (parts.includes(reason) ? parts.filter((p) => p !== reason) : [...parts, reason]).join(
    ", ",
  );
}

export function saleJam(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function saleTanggal(date: string | null | undefined): string {
  if (!date) return "—";
  const [y = 0, m = 1, d = 1] = date.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
