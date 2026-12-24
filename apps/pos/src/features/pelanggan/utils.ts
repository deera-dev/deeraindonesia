import type { SaleItem } from "../../shared/types";

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export interface GroupedSaleItem {
  kode: string;
  size: string | null;
  harga: number;
  hpp: number;
  qty: number;
  subtotal: number;
  warnaBreakdown: { warna: string; qty: number }[];
}

export function groupSaleItems(items: SaleItem[] | null | undefined): GroupedSaleItem[] {
  return (items ?? []).map((item) => {
    const harga = Number(item.harga) || 0;
    const hpp = Number(item.hpp) || 0;
    let qty = 0;
    let warnaBreakdown: GroupedSaleItem["warnaBreakdown"] = [];
    if (Array.isArray(item.warna) && item.warna.length > 0) {
      warnaBreakdown = item.warna.map((w) => ({ warna: w.nama ?? "-", qty: Number(w.qty) || 0 }));
      qty = warnaBreakdown.reduce((sum, w) => sum + w.qty, 0);
    } else {
      qty = Number(item.qty) || 0;
    }
    return {
      kode: item.kode,
      size: item.size ?? null,
      harga,
      hpp,
      qty,
      subtotal: harga * qty,
      warnaBreakdown,
    };
  });
}
