import { filterByText, findProducts } from "@deera/shared/features/search/hooks";
import { db, type LocalPelanggan, type LocalSale } from "../../lib/db";
import type { PosProduct } from "../../shared/types";

const MAX_ROWS = 20;

export interface ProductWithStock {
  product: PosProduct;
  stock: Record<string, number>;
}

export interface LocalFound {
  products: ProductWithStock[];
  kodes: string[];
  customers: LocalPelanggan[];
  sales: LocalSale[];
}

export const EMPTY_FOUND: LocalFound = { products: [], kodes: [], customers: [], sales: [] };

async function stockOf(kodes: string[]) {
  const rows = await db.stok_warna.where("kode").anyOf(kodes).toArray();
  const stock: Record<string, Record<string, number>> = {};
  for (const row of rows) {
    const total = (stock[row.kode] ??= { gudang: 0, cideng: 0, tegalgubug: 0 });
    for (const location of Object.keys(total)) {
      total[location] = total[location]! + (Number(row[location]) || 0);
    }
  }
  return stock;
}

export async function searchLocal(query: string): Promise<LocalFound> {
  if (!query) return EMPTY_FOUND;
  const all = ((await db.products.toArray()) as PosProduct[]).filter((p) => !p.discontinued);
  const { products, kodes } = findProducts(all, query);
  const shown = products.slice(0, MAX_ROWS);
  const [stock, customers, allSales] = await Promise.all([
    stockOf(shown.map((p) => p.kode)),
    db.pelanggan.orderBy("nama").toArray(),
    db.sales.orderBy("date").reverse().toArray(),
  ]);
  const sales = allSales.filter((s) => s.type !== "retur");
  const named = new Set(filterByText(sales, query, (s) => [s.buyer_name, s.buyer_hp]));
  return {
    products: shown.map((product) => ({ product, stock: stock[product.kode] ?? {} })),
    kodes,
    customers: filterByText(customers, query, (c) => [c.nama, c.no_hp, c.alamat]).slice(
      0,
      MAX_ROWS,
    ),
    sales: sales
      .filter((s) => named.has(s) || (s.items ?? []).some((i) => kodes.includes(i.kode)))
      .slice(0, MAX_ROWS),
  };
}
