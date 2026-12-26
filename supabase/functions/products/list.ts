import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

export async function listProducts(db: SupabaseClient) {
  const { data, error } = await db
    .from("products")
    .select("*")
    .order("created_at", { ascending: false })
    .order("nama", { ascending: true });

  if (error) throw error;
  return data ?? [];
}
