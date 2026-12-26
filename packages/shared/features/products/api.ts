import { invokeEdgeFunction } from "../../lib/edgeFunction";
import { type Product, productsResponseSchema } from "./schema";

export async function fetchProducts(): Promise<Product[]> {
  return invokeEdgeFunction("products", "list", undefined, productsResponseSchema);
}
