import {
  productSchema as fullProductSchema,
  productVariantSchema,
} from "@deera/shared/features/products/schema";
import { z } from "zod";

export const productSchema = fullProductSchema.omit({ hpp: true }).extend({
  variants: z.array(productVariantSchema.omit({ harga: true })),
});

export type Product = z.infer<typeof productSchema>;

export const productsResponseSchema = z.array(productSchema);
