import type { Product } from "@deera/shared/features/products/schema";
import type {
  ProducedByKodeMap,
  SalesByKodeMap,
  StokByLocation,
  StokWarnaByKodeMap,
} from "./schema";
import { totalStok } from "./utils";

export interface DetailStok extends StokByLocation {
  sizes?: Record<string, Partial<StokByLocation>>;
}

export interface SizeStat {
  size: string;
  stok: number;
  terjual: number;
  retur: number;
  dikirim: number;
  produksi: number;
  /** Cut, but rejected in finishing. */
  reject: number;
}

/** Sizes of one code have their own stock and production, so they are never added up. */
export function buildSizeStats(
  p: Pick<Product, "variants">,
  stok: DetailStok,
  sales: SalesByKodeMap,
  dikirim: SalesByKodeMap,
  producedBySize: ProducedByKodeMap,
  returBySize: Record<string, number> = {},
  rejectBySize: Record<string, number> = {},
): SizeStat[] {
  const sizeList = [...new Set((p.variants ?? []).map((v) => v.size).filter(Boolean))];
  return sizeList.map((size) => ({
    size,
    stok: totalStok(stok.sizes?.[size]),
    terjual: sales[size]?.total ?? 0,
    retur: returBySize[size] ?? 0,
    dikirim: dikirim[size]?.total ?? 0,
    produksi: producedBySize[size] ?? 0,
    reject: rejectBySize[size] ?? 0,
  }));
}

export type LoadState = "loading" | "error" | "ready";
export type FlowState = Record<"produksi" | "reject" | "terjual" | "retur" | "dikirim", LoadState>;

export const loadState = (q: { isLoading: boolean; isError?: boolean }): LoadState =>
  q.isLoading ? "loading" : q.isError ? "error" : "ready";

/** What the stock should be, or null when the numbers of this size add up. */
export function checkSize(s: SizeStat): { laku: number; seharusnya: number } | null {
  const laku = s.terjual - s.retur + s.dikirim;
  const jadi = s.produksi - s.reject;
  if (s.produksi <= 0 || s.stok + laku <= jadi) return null;
  return { laku, seharusnya: jadi - laku };
}

export interface LocationSales {
  gudang: number;
  cideng: number;
  tegalgubug: number;
  total: number;
}

export function sumSalesByLocation(salesBySize: SalesByKodeMap): LocationSales {
  const out = { gudang: 0, cideng: 0, tegalgubug: 0, total: 0 };
  for (const s of Object.values(salesBySize ?? {})) {
    out.gudang += s.gudang ?? 0;
    out.cideng += s.cideng ?? 0;
    out.tegalgubug += s.tegalgubug ?? 0;
    out.total += s.total ?? 0;
  }
  return out;
}

export interface WarnaStokRow {
  warna: string;
  gudang: number;
  cideng: number;
  tegalgubug: number;
  ngorder: number;
  total: number;
  pending?: boolean;
}

/** Pass a map with only one size to get the rows of that size. */
export function buildWarnaStok(
  stokWarnaMap: StokWarnaByKodeMap = {},
  warnaList: string[] = [],
): WarnaStokRow[] {
  if (!warnaList?.length) return [];
  const acc: Record<
    string,
    { gudang: number; cideng: number; tegalgubug: number; ngorder: number }
  > = {};
  for (const bySize of Object.values(stokWarnaMap)) {
    for (const [warna, v] of Object.entries(bySize ?? {})) {
      const a = (acc[warna] ??= { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 });
      a.gudang += v?.gudang ?? 0;
      a.cideng += v?.cideng ?? 0;
      a.tegalgubug += v?.tegalgubug ?? 0;
      a.ngorder += v?.ngorder ?? 0;
    }
  }
  const names = [
    ...warnaList,
    ...Object.keys(acc).filter((w) => w !== "_" && !warnaList.includes(w)),
  ];
  const rows: WarnaStokRow[] = names.map((warna) => {
    const a = acc[warna] ?? { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 };
    return { warna, ...a, total: totalStok(a) };
  });
  if (acc._) {
    const total = totalStok(acc._);
    if (total > 0) rows.push({ warna: "_", pending: true, ...acc._, total });
  }
  return rows;
}

/** Every size that has a price or a stock row, in the order of the product. */
export function stockSizes(
  p: Pick<Product, "variants">,
  stok: DetailStok,
  stokWarnaMap: StokWarnaByKodeMap,
): string[] {
  return [
    ...new Set([
      ...(p.variants ?? []).map((v) => v.size).filter(Boolean),
      ...Object.keys(stok.sizes ?? {}),
      ...Object.keys(stokWarnaMap),
    ]),
  ];
}
