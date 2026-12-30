import { byUse } from "@deera/shared/lib/suggest";
import type { LocalSale } from "../../lib/db";
import type { PosLocation, PosProduct, SaleLike } from "../../shared/types";

interface QuickHarga {
  label: string;
  value: number;
}

const rupiah = (n: number) => n.toLocaleString("id-ID");
const sameName = (a: string | null | undefined, b: string | null | undefined) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/** Search words for the product list: what sells most at this location comes first. */
export function productWords(
  products: PosProduct[],
  sales: LocalSale[],
  location: PosLocation,
): string[] {
  const kodes = new Set(products.map((p) => p.kode));
  const sold = sales
    .filter((s) => s.location === location)
    .flatMap((s) => [...new Set((s.items ?? []).map((i) => i.kode))]);
  return [
    ...byUse(sold).filter((kode) => kodes.has(kode)),
    ...kodes,
    ...byUse(products.flatMap((p) => p.warna ?? [])),
    ...byUse(products.map((p) => p.bahan)),
  ];
}

/** Buyer names and codes of these sales, for the boxes that search both. */
export function saleWords(sales: SaleLike[]): string[] {
  return [
    ...byUse(sales.map((s) => s.buyer_name)),
    ...byUse(sales.flatMap((s) => [...new Set((s.items ?? []).map((i) => i.kode))])),
  ];
}

/** Names of the buyers who came most. */
export function regularBuyers(sales: LocalSale[], max = 12): string[] {
  return byUse(sales.map((s) => s.buyer_name?.toUpperCase())).slice(0, max);
}

/** Earlier sales of this buyer; none when two customers share the name and neither is chosen. */
function salesOf(sales: LocalSale[], buyerName?: string | null, pelangganId?: string | null) {
  if (!buyerName?.trim()) return [];
  const named = sales.filter((s) => sameName(s.buyer_name, buyerName));
  if (pelangganId) return named.filter((s) => s.pelanggan_id === pelangganId);
  const customers = new Set(named.flatMap((s) => (s.pelanggan_id ? [s.pelanggan_id] : [])));
  return customers.size > 1 ? [] : named;
}

/** Prices for one line: the list price, what this buyer paid last, then other prices used. */
export function hargaQuick(
  item: { kode: string; size: string },
  {
    sales,
    buyerName,
    pelangganId,
    hargaDaftar,
  }: {
    sales: LocalSale[];
    buyerName?: string | null;
    pelangganId?: string | null;
    hargaDaftar?: number;
  },
): QuickHarga[] {
  const pricesIn = (list: LocalSale[]) =>
    list
      .flatMap((s) => s.items ?? [])
      .filter((i) => i.kode === item.kode && i.size === item.size)
      .map((i) => i.harga ?? 0)
      .filter((harga) => harga > 0);
  const quick: QuickHarga[] = [];
  const add = (label: string, value: number | undefined) => {
    if (value && !quick.some((q) => q.value === value)) {
      quick.push({ label: `${label}${rupiah(value)}`, value });
    }
  };
  const bought = salesOf(sales, buyerName, pelangganId);
  add("Harga daftar ", hargaDaftar);
  add("Terakhir ", pricesIn(bought)[0]);
  for (const harga of byUse(pricesIn(sales).map(String)).slice(0, 3)) add("", Number(harga));
  return quick;
}

const ROUND = [5_000, 10_000, 50_000, 100_000];

/** Discounts that bring the total down to a round amount, at most a tenth of it. */
export function diskonQuick(total: number): QuickHarga[] {
  const targets = ROUND.map((step) => Math.floor((total - 1) / step) * step);
  return [...new Set(targets)]
    .filter((target) => target > 0 && total - target <= total / 10)
    .map((target) => ({ label: `Jadi ${rupiah(target)}`, value: total - target }));
}
