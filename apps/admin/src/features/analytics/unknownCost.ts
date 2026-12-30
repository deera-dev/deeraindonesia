import { aggregateKeepQtyByKode } from "@deera/shared/features/keep/utils";
import type { SoldItem } from "../ngorder-pack/schema";
import type { StockSources } from "./stockSchema";

export interface UnknownCostSale {
  date: string;
  location: string | null;
  kode: string;
  qty: number;
}

/**
 * Pieces sold while their HPP was still empty. The server counts their whole price as profit, so
 * the reports say how many there are.
 */
export function soldWithoutCost({ sales }: Pick<StockSources, "sales">): UnknownCostSale[] {
  return sales.flatMap(({ date, type, location, items }) => {
    if (!date) return [];
    const unknown = ((items ?? []) as SoldItem[]).filter((i) => !(Number(i.hpp) > 0));
    if (unknown.length === 0) return [];
    const sign = type === "retur" ? -1 : 1;
    return Object.entries(aggregateKeepQtyByKode(unknown)).map(([kode, qty]) => ({
      date: date.slice(0, 10),
      location: location ?? null,
      kode,
      qty: sign * qty,
    }));
  });
}

export function countWithoutCost(
  sales: UnknownCostSale[],
  {
    fromDate,
    toDate,
    location,
    kode,
  }: { fromDate: string; toDate: string; location?: string | null; kode?: string | null },
): number {
  const total = sales.reduce(
    (sum, s) =>
      s.date >= fromDate &&
      s.date <= toDate &&
      (!location || s.location === location) &&
      (!kode || s.kode === kode)
        ? sum + s.qty
        : sum,
    0,
  );
  return Math.max(0, total);
}
