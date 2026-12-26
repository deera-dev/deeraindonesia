import { useQuery } from "@tanstack/react-query";
import { fetchSalesRange } from "./api";

export const keuanganKeys = {
  all: ["laporan-keuangan"] as const,
  range: (from: string, to: string) => ["laporan-keuangan", from, to] as const,
};

export function useSalesRangeQuery(from: string, to: string) {
  return useQuery({
    queryKey: keuanganKeys.range(from, to),
    queryFn: () => fetchSalesRange(from, to),
    enabled: Boolean(from && to),
  });
}
