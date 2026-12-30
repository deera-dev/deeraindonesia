import { z } from "zod";

export const generationSetStatusSchema = z.enum([
  "queued",
  "processing",
  "completed",
  "partial",
  "failed",
]);
export type GenerationSetStatus = z.infer<typeof generationSetStatusSchema>;

/** The picture a photo had before it was made again. */
const previousPhotoSchema = z.object({
  generationId: z.string(),
  imageUrl: z.string(),
  thumbUrl: z.string().nullable(),
});
export type PreviousPhoto = z.infer<typeof previousPhotoSchema>;
export const previousPhotosSchema = z.object({ photos: z.array(previousPhotoSchema) });

export const generationSchema = z.object({
  id: z.string(),
  image_role: z.string(),
  status: z.string(),
  output_image_url: z.string().nullable(),
  output_thumb_url: z.string().nullable(),
  error_message: z.string().nullable(),
  variant_warna: z.string().nullable(),
  /** The uploaded photo of a series colour. Missing until studio-data sends it. */
  variant_product_images: z.object({ image: z.string().nullish() }).nullish().catch(null),
  video_status: z.string().nullable(),
  video_url: z.string().nullable(),
  created_at: z.string(),
  /** Filled in by the page, see withPrevious. */
  previous: previousPhotoSchema.optional(),
});
export type Generation = z.infer<typeof generationSchema>;

export const generationSetSchema = z.object({
  id: z.string(),
  product_kode: z.string().nullable(),
  sampel_nomor: z.string().nullable(),
  /** The main colour chosen on Generate. Missing until studio-data sends it. */
  product_warna: z.string().nullish(),
  status: generationSetStatusSchema,
  total_cost: z.number().nullable(),
  video_cost: z.number().nullable(),
  published_at: z.string().nullable(),
  created_at: z.string(),
  lineup_color_refs: z.array(z.object({ warna: z.string(), image: z.string() })).catch([]),
  lineup_color_order: z.array(z.string()).catch([]),
  product_images: z
    .object({
      usePin: z.boolean().optional(),
      front: z.string().nullish().catch(null),
      back: z.string().nullish().catch(null),
      fullBody: z.string().nullish().catch(null),
    })
    .nullish()
    .catch(null),
  ai_generations: z.array(generationSchema),
});
export type GenerationSet = z.infer<typeof generationSetSchema>;

export const generationSetsResponseSchema = z.array(generationSetSchema);

export interface GenerationSetPage {
  sets: GenerationSet[];
  total: number;
}

export interface PublishImageIds {
  utama: string;
  detail: string[];
  seri: string[];
}

export const publishResultSchema = z.object({ publishedAt: z.string() });
export type PublishResult = z.infer<typeof publishResultSchema>;

export const transferResultSchema = z.object({
  oldKode: z.string(),
  newKode: z.string(),
  republished: z.boolean(),
  republishSkippedReason: z.string().nullable().catch(null),
});
export type TransferResult = z.infer<typeof transferResultSchema>;

export const startedSetSchema = z.object({ generationSetId: z.string() });
export type StartedSet = z.infer<typeof startedSetSchema>;

export interface SeriDraft {
  warna: string;
  image: string | null;
}

export const transferTargetSchema = z.object({ kode: z.string() });
export type TransferTarget = z.infer<typeof transferTargetSchema>;
export const transferTargetsResponseSchema = z.array(transferTargetSchema);

export const collageResultSchema = z.object({ generationId: z.string(), imageUrl: z.string() });
export type CollageResult = z.infer<typeof collageResultSchema>;

export interface LineupColorDraft {
  warna: string;
  image: string | null;
}

export interface LineupStartInput {
  setId: string;
  colors: { warna: string; image: string }[];
  style: string;
  styleNote?: string;
}

export const lineupStartSchema = z.object({ requestId: z.string() });

export const lineupFinishSchema = z.object({
  status: z.enum(["processing", "completed", "failed"]),
  generationId: z.string().optional(),
  imageUrl: z.string().nullable().optional(),
  error: z.string().optional(),
});
export type LineupFinish = z.infer<typeof lineupFinishSchema>;

export const productPhotoRowSchema = z.object({
  image: z.string().nullable().catch(null),
  detail: z
    .array(z.unknown())
    .catch([])
    .transform((list) => list.filter((u): u is string => typeof u === "string" && u.length > 0)),
  seri_warna: z.string().nullable().catch(null),
});
export type ProductPhotoRow = z.infer<typeof productPhotoRowSchema>;

export interface ProductPhoto {
  url: string;
  thumb: string;
  label: string;
}

export const ungeneratedProductSchema = z.object({
  kode: z.string(),
  bahan: z.string().nullish(),
  image: z.string(),
});
export type UngeneratedProduct = z.infer<typeof ungeneratedProductSchema>;
export const ungeneratedProductsResponseSchema = z.array(ungeneratedProductSchema);

export const ensuredSetSchema = z.object({ id: z.string() });
