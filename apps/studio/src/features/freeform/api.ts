import { supabase } from "@deera/shared/lib/supabase";
import { invokeAction } from "../../shared/lib/edgeFunction";
import {
  type ComboPhotoRequest,
  type FreeformItem,
  type FreeformPoll,
  type FreeformRequest,
  freeformListSchema,
  freeformPollSchema,
  freeformStartSchema,
  type MarketingPhotoRequest,
} from "./schema";
import { HISTORY_LIMIT } from "./utils";

export async function fetchFreeformHistory(): Promise<FreeformItem[]> {
  const { data, error } = await supabase
    .from("freeform_generations")
    .select("id, prompt, status, output_image_url, output_thumb_url, error_message, created_at")
    .order("created_at", { ascending: false })
    .limit(HISTORY_LIMIT);
  if (error) throw error;
  return freeformListSchema.parse(data ?? []);
}

export async function startFreeform(req: FreeformRequest): Promise<string> {
  const result = await invokeAction(
    "studio-ai-freeform",
    "start",
    req,
    freeformStartSchema,
    "Generate gagal dimulai. Coba lagi.",
  );
  return result.id;
}

export async function startMarketingPhoto(req: MarketingPhotoRequest): Promise<string> {
  const result = await invokeAction(
    "studio-ai-freeform",
    "marketing",
    { sourceImageUrl: req.sourceImageUrl, sceneDescription: req.sceneDescription.trim() },
    freeformStartSchema,
    "Foto marketing gagal dimulai. Coba lagi.",
  );
  return result.id;
}

export async function startComboPhoto(req: ComboPhotoRequest): Promise<string> {
  const result = await invokeAction(
    "studio-ai-freeform",
    "combo",
    { sourceImageUrls: req.sourceImageUrls, sceneDescription: req.sceneDescription.trim() },
    freeformStartSchema,
    "Foto gabungan gagal dimulai. Coba lagi.",
  );
  return result.id;
}

export function pollFreeform(id: string): Promise<FreeformPoll> {
  return invokeAction(
    "studio-ai-freeform",
    "poll",
    { id },
    freeformPollSchema,
    "Status gambar gagal dicek. Coba lagi.",
  );
}
