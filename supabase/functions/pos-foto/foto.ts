import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { asRaw } from "../_shared/input.ts";

function kodes(input: unknown): string[] {
  const list = asRaw(input).kodes;
  if (!Array.isArray(list)) throw new Error("Daftar kode tidak valid.");
  const clean = list.filter((k): k is string => typeof k === "string" && k.trim() !== "");
  if (clean.length > 200) throw new Error("Terlalu banyak produk sekaligus.");
  return clean;
}

export async function productPhotos(db: SupabaseClient, input: unknown) {
  const list = kodes(input);
  if (!list.length) return [];
  const { data, error } = await db
    .from("products")
    .select("kode, nama, image, seri_warna")
    .in("kode", list);
  if (error) throw error;
  return data ?? [];
}

export async function kolasePilihan(db: SupabaseClient, input: unknown) {
  const list = kodes(input);
  if (!list.length) return {};
  const { data: sets, error: setsError } = await db
    .from("ai_generation_sets")
    .select("id, product_kode")
    .in("product_kode", list);
  if (setsError) throw setsError;
  if (!sets?.length) return {};

  const setIdToKode = new Map<string, string>(
    (sets as { id: string; product_kode: string }[]).map((s) => [s.id, s.product_kode]),
  );
  const { data: gens, error: gensError } = await db
    .from("ai_generations")
    .select("generation_set_id, output_image_url, output_thumb_url, created_at")
    .in("generation_set_id", [...setIdToKode.keys()])
    .eq("image_role", "kolase_pilihan")
    .eq("status", "completed")
    .order("created_at", { ascending: false });
  if (gensError) throw gensError;

  const byKode: Record<string, string> = {};
  for (const g of (gens ?? []) as {
    generation_set_id: string;
    output_image_url: string;
    output_thumb_url: string | null;
  }[]) {
    const kode = setIdToKode.get(g.generation_set_id);
    if (kode && !byKode[kode]) byKode[kode] = g.output_thumb_url || g.output_image_url;
  }
  return byKode;
}
