import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

export async function activeKeepItems(db: SupabaseClient) {
  const { data, error } = await db.from("keep_orders").select("items").eq("status", "aktif");
  if (error) throw error;
  return ((data ?? []) as { items: unknown[] | null }[]).flatMap((row) => row.items ?? []);
}
