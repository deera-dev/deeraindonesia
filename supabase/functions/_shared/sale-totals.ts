export interface SoldItem {
  harga?: number | null;
  hpp?: number | null;
  qty?: number | null;
  warna?: { qty?: number | null }[] | string | null;
}

export interface SoldNota {
  type?: string | null;
  /** Rupiah off the whole nota. */
  discount?: number | null;
  items?: SoldItem[] | null;
}

/** Kasir saves the pieces per colour and leaves `qty` empty, so the colours go first. */
export function itemQty(item: SoldItem): number {
  if (Array.isArray(item.warna) && item.warna.length > 0) {
    return item.warna.reduce((s, w) => s + (w.qty ?? 0), 0);
  }
  return item.qty ?? 0;
}

/**
 * What one nota adds to the figures. The discount comes off the same way as in the database's
 * sales_flat(), so every report shows the Dasbor's profit. A return already stores the price
 * after it, and counts as minus.
 */
export function saleTotals(sale: SoldNota): {
  pcs: number;
  omzet: number;
  modal: number;
  margin: number;
} {
  let pcs = 0,
    gross = 0,
    modal = 0;
  for (const item of sale.items ?? []) {
    const q = itemQty(item);
    pcs += q;
    gross += (item.harga ?? 0) * q;
    modal += (item.hpp ?? 0) * q;
  }
  const discount = sale.type === "sale" && gross > 0 ? Math.min(gross, sale.discount ?? 0) : 0;
  const omzet = gross - discount;
  const sign = sale.type === "retur" ? -1 : 1;
  return {
    pcs: sign * pcs,
    omzet: sign * omzet,
    modal: sign * modal,
    margin: sign * (omzet - modal),
  };
}
