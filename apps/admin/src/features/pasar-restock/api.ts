import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type { PasarRestockData } from "./schema";

export async function fetchPasarRestock(
  market: string | null | undefined,
  target: number,
): Promise<PasarRestockData> {
  if (!market) return { restock: [], tidak_bergerak: [] };
  return invokeEdgeFunction<PasarRestockData>("admin-stok", "pasar-restock", { market, target });
}
