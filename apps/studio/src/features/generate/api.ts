import { invokeAction } from "../../shared/lib/edgeFunction";
import {
  type GenerateSetPayload,
  type PollResult,
  type ProductOption,
  pollResultSchema,
  productOptionsResponseSchema,
  type StartResult,
  startResultSchema,
} from "./schema";
import { PRODUCT_SEARCH_LIMIT, sanitizeSearch } from "./utils";

export function startGenerateSet(payload: GenerateSetPayload): Promise<StartResult> {
  return invokeAction(
    "studio-ai-image",
    "generateSet",
    payload,
    startResultSchema,
    "Generate foto gagal dimulai. Coba lagi.",
  );
}

export function pollGenerateSet(setId: string): Promise<PollResult> {
  return invokeAction(
    "studio-ai-image",
    "poll",
    { setId },
    pollResultSchema,
    "Status generate foto gagal dibaca. Sistem akan mencoba lagi.",
  );
}

export function searchProducts(search: string): Promise<ProductOption[]> {
  return invokeAction(
    "studio-data",
    "generateProducts",
    { search: sanitizeSearch(search), limit: PRODUCT_SEARCH_LIMIT },
    productOptionsResponseSchema,
    "Daftar produk gagal dimuat. Coba lagi.",
  );
}
