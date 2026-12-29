import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type { ProductHistoryRow, RiwayatCategory } from "./schema";

export function fetchProductHistory({
  dateFrom,
  dateTo,
  category,
}: {
  dateFrom: string | null;
  dateTo: string | null;
  category: RiwayatCategory;
}): Promise<ProductHistoryRow[]> {
  return invokeEdgeFunction<ProductHistoryRow[]>("pos-riwayat", "list", {
    dateFrom,
    dateTo,
    category,
  });
}
