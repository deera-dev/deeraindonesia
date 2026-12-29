import { formatHarga } from "@deera/shared/lib/constants";
import type { LocalSale } from "../../lib/db";
import { effectiveQty } from "../../shared/lib/salesUtils";

export interface ProductTotal {
  kode: string;
  qty: number;
  sizes: { size: string; qty: number }[];
}

/** Pieces per code, most first, with its sizes on the side. */
export function piecesByCode(sales: LocalSale[]): ProductTotal[] {
  const map = new Map<string, ProductTotal>();
  for (const sale of sales) {
    for (const item of sale.items ?? []) {
      const qty = effectiveQty(item);
      const row = map.get(item.kode) ?? { kode: item.kode, qty: 0, sizes: [] };
      row.qty += qty;
      const name = item.size ?? "";
      const size = row.sizes.find((s) => s.size === name);
      if (size) size.qty += qty;
      else row.sizes.push({ size: name, qty });
      map.set(item.kode, row);
    }
  }
  const rows = [...map.values()].sort((a, b) => b.qty - a.qty);
  for (const row of rows) row.sizes.sort((a, b) => b.qty - a.qty);
  return rows;
}

export const sizesLabel = (row: ProductTotal) =>
  row.sizes.map((s) => `${s.size} ${s.qty}`.trim()).join(", ");

export function pasarSummary(rows: LocalSale[], location: string) {
  const sold = rows.filter((s) => s.location === location && s.type !== "retur");
  const returned = rows.filter((s) => s.location === location && s.type === "retur");
  const products = piecesByCode(sold);
  return {
    transaksi: sold.length,
    returCount: returned.length,
    omset: sold.reduce((s, t) => s + (t.total ?? 0), 0),
    totalRetur: returned.reduce((s, t) => s + (t.total ?? 0), 0),
    pcs: products.reduce((s, p) => s + p.qty, 0),
    topProds: products.slice(0, 5),
  };
}

export type PasarSummary = ReturnType<typeof pasarSummary>;

export interface PasarDay {
  key: string;
  date: string;
  location: string;
  rows: LocalSale[];
}

export const saleDay = (s: LocalSale) => s.date ?? s.created_at?.split("T")[0];

/** Market days with at least one sale, newest first. */
export function groupPasarDays(sales: LocalSale[]): PasarDay[] {
  const days = new Map<string, PasarDay>();
  for (const s of sales) {
    const date = saleDay(s);
    const key = `${date}|${s.location}`;
    const day = days.get(key) ?? { key, date, location: s.location, rows: [] };
    day.rows.push(s);
    days.set(key, day);
  }
  return [...days.values()]
    .filter((d) => d.rows.some((r) => r.type !== "retur"))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const longDate = (date: Date) =>
  date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export function pasarShareText(locLabel: string, dateLabel: string, r: PasarSummary): string {
  const lines = [
    `Laporan Pasar ${locLabel}`,
    dateLabel,
    "",
    `Omset     : Rp ${formatHarga(r.omset)}`,
    `Barang    : ${r.pcs} pcs`,
    `Transaksi : ${r.transaksi}`,
  ];
  if (r.totalRetur > 0) lines.push(`Retur     : Rp ${formatHarga(r.totalRetur)}`);
  if (r.topProds.length > 0) {
    lines.push("", "Top produk:");
    r.topProds.forEach((p, i) => lines.push(`  ${i + 1}. ${p.kode} - ${p.qty} pcs`));
  }
  return lines.join("\n");
}

export interface BuyerTotal {
  key: string;
  nama: string;
  total: number;
  count: number;
  hp: string | null;
  pelangganId: string | null;
}

/** Named buyers, the biggest total first. */
export function buyerTotals(sales: LocalSale[]): BuyerTotal[] {
  const map = new Map<string, BuyerTotal>();
  for (const t of sales) {
    if (!t.buyer_name) continue;
    const key = t.buyer_name.trim().toLowerCase();
    const row = map.get(key) ?? {
      key,
      nama: t.buyer_name,
      total: 0,
      count: 0,
      hp: t.buyer_hp ?? null,
      pelangganId: null,
    };
    row.total += t.total ?? 0;
    row.count += 1;
    row.pelangganId ??= t.pelanggan_id ?? null;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

export function locationTotals(sales: LocalSale[]) {
  const map = new Map<string, { loc: string; total: number; count: number }>();
  for (const t of sales) {
    const loc = t.location ?? "—";
    const row = map.get(loc) ?? { loc, total: 0, count: 0 };
    row.total += t.total ?? 0;
    row.count += 1;
    map.set(loc, row);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}
