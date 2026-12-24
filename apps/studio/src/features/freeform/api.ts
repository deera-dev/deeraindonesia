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

export function fetchFreeformHistory(): Promise<FreeformItem[]> {
  return invokeAction(
    "studio-data",
    "freeformHistory",
    { limit: HISTORY_LIMIT },
    freeformListSchema,
    "Riwayat foto bebas gagal dimuat. Coba muat ulang halaman.",
  );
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
