import { z } from "zod";

export const freeformStatusSchema = z.enum(["processing", "completed", "failed"]);

export const freeformItemSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  status: freeformStatusSchema,
  output_image_url: z.string().nullable(),
  output_thumb_url: z.string().nullable(),
  error_message: z.string().nullable(),
  created_at: z.string(),
});

export const freeformListSchema = z.array(freeformItemSchema);

export const freeformStartSchema = z.object({ id: z.string() });

export const freeformPollSchema = z.object({
  id: z.string(),
  status: freeformStatusSchema,
  output_image_url: z.string().nullable(),
  output_thumb_url: z.string().nullable(),
  error_message: z.string().nullable(),
});

export type FreeformStatus = z.infer<typeof freeformStatusSchema>;
export type FreeformItem = z.infer<typeof freeformItemSchema>;
export type FreeformPoll = z.infer<typeof freeformPollSchema>;

export interface MarketingPhotoRequest {
  sourceImageUrl: string;
  sceneDescription: string;
}

export interface ComboPhotoRequest {
  sourceImageUrls: string[];
  sceneDescription: string;
}

export interface FreeformRequest {
  prompt: string;
  referenceImageUrls: string[];
  aspectRatio: string;
}
