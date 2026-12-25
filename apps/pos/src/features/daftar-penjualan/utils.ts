import type { LocalSale } from "../../lib/db";
import { effectiveQty } from "../../shared/lib/salesUtils";

export function salePcs(sale: Pick<LocalSale, "items">): number {
  return (sale.items ?? []).reduce((s, item) => s + (effectiveQty(item) ?? 0), 0);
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
