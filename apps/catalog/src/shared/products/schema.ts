import { productSchema as fullProductSchema } from "@deera/shared/features/products/schema";
import { z } from "zod";

export const productSchema = fullProductSchema.omit({ hpp: true });

export type Product = z.infer<typeof productSchema>;

export const productsResponseSchema = z.array(productSchema);
