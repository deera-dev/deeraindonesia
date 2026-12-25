import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { type Product, productsResponseSchema } from "./schema";

export function fetchProducts(): Promise<Product[]> {
  return invokeEdgeFunction("products", "listPublic", {}, productsResponseSchema);
}
