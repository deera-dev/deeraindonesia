import { invokeEdgeFunction } from "../../lib/edgeFunction";
import { type SearchResponse, searchResponseSchema } from "./schema";

export type SearchScope = "admin" | "pos";

export function searchRecords(
  scope: SearchScope,
  query: string,
  kodes: string[],
): Promise<SearchResponse> {
  return invokeEdgeFunction("search", scope, { query, kodes }, searchResponseSchema);
}
