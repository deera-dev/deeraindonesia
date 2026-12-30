import { fetchActiveKeepItems } from "@deera/shared/features/keep/api";
import { fetchStokByLocation } from "@deera/shared/features/stok/api";
import { fetchTransfers } from "@deera/shared/features/transfers/api";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { fetchBukuPotonganData } from "../buku-potongan/api";
import { fetchSalesRange } from "../laporan-keuangan/api";
import type { PackSources, SoldRow } from "./schema";
import { daysAgo, SALES_DAYS } from "./utils";

export async function fetchPackSources(): Promise<PackSources> {
  const [sales, book, gudang, carried, kept, pending] = await Promise.all([
    fetchSalesRange(daysAgo(SALES_DAYS), localDateStr()),
    fetchBukuPotonganData(),
    fetchStokByLocation("gudang"),
    fetchStokByLocation("ngorder"),
    fetchActiveKeepItems(),
    fetchTransfers("pending"),
  ]);
  return {
    sales: sales as SoldRow[],
    everSold: book.soldMap,
    allStock: book.stokRows,
    gudang,
    carried,
    kept,
    pending,
  };
}
