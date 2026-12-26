import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

export const VALID_LOCATIONS = ["gudang", "cideng", "tegalgubug", "ngorder"] as const;

export async function stokByLocation(db: SupabaseClient, input: unknown) {
  const location = (input as { location?: unknown } | null)?.location;
  if (typeof location !== "string" || !(VALID_LOCATIONS as readonly string[]).includes(location)) {
    throw new Error(`Lokasi tidak dikenal: ${String(location)}`);
  }

  const { data, error } = await db
    .from("stok_warna")
    .select("id, kode, size, warna, gudang, cideng, tegalgubug, ngorder")
    .gt(location, 0)
    .order("kode", { ascending: true })
    .order("size", { ascending: true });

  if (error) throw error;
  return data ?? [];
}
