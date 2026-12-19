import { supabase } from "@deera/shared/lib/supabase";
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

export async function searchProducts(search: string): Promise<ProductOption[]> {
  const term = sanitizeSearch(search);
  const base = supabase.from("products").select("kode, nama, warna, image");
  const query = term
    ? base.or(`kode.ilike.%${term}%,nama.ilike.%${term}%`).order("kode")
    : base.order("position", { ascending: true });
  const { data, error } = await query.limit(PRODUCT_SEARCH_LIMIT);
  if (error) throw error;
  return productOptionsResponseSchema.parse(data ?? []);
}
