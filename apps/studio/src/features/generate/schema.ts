import { z } from "zod";

export const backgroundModeSchema = z.enum(["auto", "preset", "ai_improvised"]);
export type BackgroundMode = z.infer<typeof backgroundModeSchema>;

export const imageSlotKeys = [
  "front",
  "back",
  "detailBack",
  "detailNeck",
  "detailSleeve",
  "detailHand",
  "detailHem",
  "fullBody",
] as const;
export type ImageSlotKey = (typeof imageSlotKeys)[number];
export type ProductImages = Record<ImageSlotKey, string | null>;

export interface SeriEntryDraft {
  warna: string;
  image: string | null;
  /** Kept for when this colour becomes the main one again. Never sent. */
  back?: string | null;
}

export type PickerMode = "produk" | "sampel";

export interface GenerateForm {
  modelId: string;
  poseId: string;
  pickerMode: PickerMode;
  productKode: string | null;
  productWarna: string;
  productImages: ProductImages;
  seriEntries: SeriEntryDraft[];
  backgroundMode: BackgroundMode;
  backgroundPresetId: string;
  accessoryPresetIds: string[];
  usePin: boolean;
}

export interface GenerateSetPayload {
  modelId: string;
  poseId: string;
  productKode?: string;
  backgroundMode: BackgroundMode;
  backgroundPresetId?: string;
  accessoryPresetIds: string[];
  productImages: Partial<Record<ImageSlotKey, string>> & { front: string };
  productWarna?: string;
  seriEntries: { warna: string; image: string }[];
  usePin: boolean;
}

export const startResultSchema = z.object({ generationSetId: z.string() });
export type StartResult = z.infer<typeof startResultSchema>;

export const pollStatusSchema = z.enum(["processing", "completed", "partial", "failed"]);
export type PollStatus = z.infer<typeof pollStatusSchema>;

export const polledGenerationSchema = z.object({
  id: z.string(),
  image_role: z.string(),
  status: z.string(),
  variant_warna: z.string().nullable(),
  output_image_url: z.string().nullable(),
  output_thumb_url: z.string().nullable(),
  error_message: z.string().nullable(),
});
export type PolledGeneration = z.infer<typeof polledGenerationSchema>;

export const pollResultSchema = z.object({
  status: pollStatusSchema,
  totalCost: z.number(),
  generations: z.array(polledGenerationSchema),
});
export type PollResult = z.infer<typeof pollResultSchema>;

export const productOptionSchema = z.object({
  kode: z.string(),
  warna: z.array(z.string()).nullable().catch(null),
  image: z.string().nullable(),
});
export type ProductOption = z.infer<typeof productOptionSchema>;
export const productOptionsResponseSchema = z.array(productOptionSchema);
