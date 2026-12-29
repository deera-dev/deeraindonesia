import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useSalesRangeQuery } from "./queries";

export function useKeuanganSales(from: string, to: string) {
  const { data, isLoading, error, refetch } = useSalesRangeQuery(from, to);
  return {
    sales: data ?? [],
    loading: isLoading,
    error: error ? friendlyError("memuat data keuangan", error) : null,
    refetch,
  };
}
