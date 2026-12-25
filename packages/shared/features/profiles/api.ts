import { supabase } from "../../lib/supabase";
import { type Profile, profilesResponseSchema } from "./schema";

export type { Profile };

export async function fetchAllProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name")
    .order("full_name", { ascending: true });

  if (error) throw error;
  return profilesResponseSchema.parse(data ?? []);
}
