import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

export const CATALOG_RPCS = {
  soldOut: "get_sold_out_kodes",
  limitedStok: "get_limited_stok_kodes",
  baru: "get_baru_kodes",
  terlaris: "get_terlaris_kodes",
} as const;

export async function listPublicProducts(db: SupabaseClient) {
  const { data, error } = await db
    .from("products_public")
    .select("*")
    .order("created_at", { ascending: false })
    .order("nama", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function catalogRpc(db: SupabaseClient, name: string) {
  const { data, error } = await db.rpc(name);
  if (error) throw error;
  return data ?? [];
}
