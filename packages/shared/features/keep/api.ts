import { invokeEdgeFunction } from "../../lib/edgeFunction";
import type { KeepItem } from "./utils";

export async function fetchActiveKeepItems(): Promise<KeepItem[]> {
  const items = await invokeEdgeFunction<KeepItem[] | null>("keep", "active-items");
  return items ?? [];
}
