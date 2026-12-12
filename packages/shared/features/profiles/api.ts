import { supabase } from "../../lib/supabase";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
}

export async function fetchAllProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name")
    .order("full_name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Profile[];
}
