import { supabase } from "@deera/shared/lib/supabase";
import { type GenerationSetPage, generationSetsResponseSchema } from "./schema";
import { PAGE_SIZE, sanitizeSearch } from "./utils";

const SET_COLUMNS =
  "id, product_kode, sampel_nomor, status, total_cost, video_cost, published_at, created_at, ai_generations(id, image_role, status, output_image_url, output_thumb_url, error_message, variant_warna, video_status, video_url, created_at)";

export async function fetchGenerationSets(params: {
  search: string;
  page: number;
}): Promise<GenerationSetPage> {
  let query = supabase
    .from("ai_generation_sets")
    .select(SET_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false });
  const term = sanitizeSearch(params.search);
  if (term) {
    query = query.or(`product_kode.ilike.%${term}%,sampel_nomor.ilike.%${term}%`);
  }
  const from = params.page * PAGE_SIZE;
  const { data, error, count } = await query.range(from, from + PAGE_SIZE - 1);
  if (error) throw error;
  return { sets: generationSetsResponseSchema.parse(data ?? []), total: count ?? 0 };
}
