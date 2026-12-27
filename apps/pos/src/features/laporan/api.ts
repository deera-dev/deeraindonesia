import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";

const FN = "pos-laporan";

export async function fetchPasarHistorySales(since: string, today: string) {
  try {
    return await invokeEdgeFunction<unknown[]>(FN, "pasar-history", { since, today });
  } catch (err) {
    console.error("[pos-laporan] pasar-history:", err);
    return null;
  }
}
