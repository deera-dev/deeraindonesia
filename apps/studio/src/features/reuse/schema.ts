import { z } from "zod";

export const productInfoSchema = z.object({
  kode: z.string(),
  image: z.string().nullable(),
  warna: z.array(z.string()),
  sizes: z.array(z.string()),
});
export type ProductInfo = z.infer<typeof productInfoSchema>;

export const sourceSetSchema = z.object({
  id: z.string(),
  kode: z.string(),
  sizes: z.array(z.string()),
  image: z.string(),
  published: z.boolean(),
  createdAt: z.string(),
  twin: z.boolean(),
  colors: z.array(
    z.object({
      key: z.string(),
      main: z.boolean(),
      warna: z.string().nullable(),
      photo: z.string(),
      photos: z.number(),
    }),
  ),
  prints: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(["collage", "lineup"]),
      photo: z.string(),
      warna: z.array(z.string()),
    }),
  ),
});
export type SourceSet = z.infer<typeof sourceSetSchema>;
export type SourceColor = SourceSet["colors"][number];
export type SourcePrint = SourceSet["prints"][number];

export const sourcesResponseSchema = z.object({
  target: productInfoSchema,
  sources: z.array(sourceSetSchema),
});
export type SourcesResponse = z.infer<typeof sourcesResponseSchema>;

export const targetProductSchema = productInfoSchema.extend({
  twin: z.boolean(),
  hasPhotos: z.boolean(),
});
export type TargetProduct = z.infer<typeof targetProductSchema>;

export const targetsResponseSchema = z.object({
  source: sourceSetSchema.nullable(),
  products: z.array(targetProductSchema),
});
export type TargetsResponse = z.infer<typeof targetsResponseSchema>;

export const copyResultSchema = z.object({ setId: z.string(), photos: z.number() });
export type CopyResult = z.infer<typeof copyResultSchema>;

/** Which colour of the other code each photo gets. Null leaves the photo out. */
export type Picks = Record<string, string | null>;

export interface ReuseInput {
  sourceId: string;
  kode: string;
  picks: { key: string; warna: string }[];
  prints: string[];
  size: string;
}
