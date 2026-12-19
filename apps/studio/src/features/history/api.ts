import { supabase } from "@deera/shared/lib/supabase";
import { invokeAction } from "../../shared/lib/edgeFunction";
import {
  type CollageResult,
  collageResultSchema,
  type GenerationSetPage,
  generationSetsResponseSchema,
  type LineupFinish,
  type LineupStartInput,
  lineupFinishSchema,
  lineupStartSchema,
  type PublishImageIds,
  type PublishResult,
  publishResultSchema,
  type StartedSet,
  startedSetSchema,
  type TransferResult,
  type TransferTarget,
  transferResultSchema,
  transferTargetsResponseSchema,
} from "./schema";
import { PAGE_SIZE, sanitizeSearch, TRANSFER_SEARCH_LIMIT } from "./utils";

const SET_COLUMNS =
  "id, product_kode, sampel_nomor, status, total_cost, video_cost, published_at, created_at, lineup_color_refs, lineup_color_order, ai_generations(id, image_role, status, output_image_url, output_thumb_url, error_message, variant_warna, video_status, video_url, created_at)";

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

export function publishGenerationSet(input: {
  generationSetId: string;
  imageIds: PublishImageIds;
}): Promise<PublishResult> {
  return invokeAction(
    "studio-publish",
    "publish",
    input,
    publishResultSchema,
    "Publish ke katalog gagal. Coba lagi.",
  );
}

export function transferGenerationSet(input: {
  generationSetId: string;
  newKode: string;
}): Promise<TransferResult> {
  return invokeAction(
    "studio-publish",
    "transfer",
    input,
    transferResultSchema,
    "Gagal memindahkan set ke produk lain. Coba lagi.",
  );
}

export async function searchTransferTargets(
  search: string,
  excludeKode: string | null,
): Promise<TransferTarget[]> {
  const term = sanitizeSearch(search);
  if (!term) return [];
  const { data, error } = await supabase
    .from("products")
    .select("kode, nama")
    .or(`kode.ilike.%${term}%,nama.ilike.%${term}%`)
    .order("kode")
    .limit(TRANSFER_SEARCH_LIMIT + 1);
  if (error) throw error;
  return transferTargetsResponseSchema
    .parse(data ?? [])
    .filter((p) => p.kode !== excludeKode)
    .slice(0, TRANSFER_SEARCH_LIMIT);
}

export function addSeriToSet(input: {
  setId: string;
  seriEntries: { warna: string; image: string }[];
}): Promise<StartedSet> {
  return invokeAction(
    "studio-ai-image",
    "addSeri",
    input,
    startedSetSchema,
    "Warna seri gagal ditambahkan. Coba lagi.",
  );
}

export function regenerateGeneration(input: {
  generationId: string;
  note?: string;
  referenceImageUrls: string[];
  lockGarment?: boolean;
}): Promise<StartedSet> {
  return invokeAction(
    "studio-ai-image",
    "regenerate",
    input,
    startedSetSchema,
    "Foto gagal digenerate ulang. Coba lagi.",
  );
}

export function createCollage(input: {
  setId: string;
  leftGenerationId: string;
  rightGenerationId: string;
  kode?: string;
  size?: string;
  showInfo: boolean;
}): Promise<CollageResult> {
  return invokeAction(
    "studio-template",
    "collage",
    input,
    collageResultSchema,
    "Kolase gagal dibuat. Coba lagi.",
  );
}

export async function startLineup(input: LineupStartInput): Promise<string> {
  const result = await invokeAction(
    "studio-template",
    "lineupStart",
    { ...input, styleNote: input.styleNote?.trim() || undefined },
    lineupStartSchema,
    "Lineup warna gagal dimulai. Coba lagi.",
  );
  return result.requestId;
}

export function finishLineup(input: {
  setId: string;
  requestId: string;
  style: string;
}): Promise<LineupFinish> {
  return invokeAction(
    "studio-template",
    "lineupFinish",
    input,
    lineupFinishSchema,
    "Status lineup warna gagal dicek. Coba lagi.",
  );
}
