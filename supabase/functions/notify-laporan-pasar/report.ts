import { itemQty, type SoldItem, type SoldNota, saleTotals } from "../_shared/sale-totals.ts";

export interface MarketSale extends SoldNota {
  total?: number | null;
  items?: (SoldItem & { kode: string })[] | null;
}

export function marketReport(rows: MarketSale[]) {
  const penjualan = rows.filter((s) => s.type !== "retur");
  const retur = rows.filter((s) => s.type === "retur");
  const omset = penjualan.reduce((s, t) => s + (t.total ?? 0), 0);
  const keuntungan = Math.round(penjualan.reduce((s, t) => s + saleTotals(t).margin, 0));

  const pcsByCode = new Map<string, number>();
  for (const item of penjualan.flatMap((s) => s.items ?? [])) {
    pcsByCode.set(item.kode, (pcsByCode.get(item.kode) ?? 0) + itemQty(item));
  }

  return {
    omset,
    keuntungan,
    marginPct: omset > 0 ? Math.round((keuntungan / omset) * 100) : 0,
    totalRetur: retur.reduce((s, t) => s + (t.total ?? 0), 0),
    transaksi: penjualan.length,
    topProds: [...pcsByCode]
      .map(([kode, qty]) => ({ kode, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 3),
  };
}
