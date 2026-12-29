import { z } from "zod";

export const profileSchema = z.object({
  id: z.string(),
  email: z.string().nullable(),
  full_name: z.string().nullable(),
});

export type Profile = z.infer<typeof profileSchema>;

export const profilesResponseSchema = z.array(profileSchema);
