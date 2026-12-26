import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type { KeuanganSale } from "./schema";

export async function fetchSalesRange(from: string, to: string): Promise<KeuanganSale[]> {
  return (
    (await invokeEdgeFunction<KeuanganSale[]>("admin-laporan", "keuangan-sales", { from, to })) ??
    []
  );
}
