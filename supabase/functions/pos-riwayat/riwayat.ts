import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { asRaw, optionalDate } from "../_shared/input.ts";

const CATEGORY_MAP: Record<string, string[]> = {
  pelanggan: ["pelanggan"],
  produk: ["produk"],
  stok: ["stok", "transfer"],
  produksi: ["produksi"],
};

export async function listHistory(db: SupabaseClient, input: unknown) {
  const r = asRaw(input);
  const dateFrom = optionalDate(r.dateFrom);
  const dateTo = optionalDate(r.dateTo);
  const category = typeof r.category === "string" ? r.category : "semua";

  let q = db
    .from("product_history")
    .select("*")
    .order("changed_at", { ascending: false })
    .limit(300);
  if (dateFrom) q = q.gte("changed_at", `${dateFrom}T00:00:00.000Z`);
  if (dateTo) q = q.lte("changed_at", `${dateTo}T23:59:59.999Z`);
  const categories = CATEGORY_MAP[category];
  if (categories) q = q.in("category", categories);

  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}
