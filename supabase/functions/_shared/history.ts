import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

export interface HistoryInput {
  action: string;
  category: string;
  kode: string;
  nama: string;
  snapshot: unknown;
  before?: unknown;
}

export async function logHistory(db: SupabaseClient, input: HistoryInput) {
  try {
    const { error } = await db.rpc("log_history", {
      p_action: input.action,
      p_category: input.category,
      p_kode: input.kode,
      p_nama: input.nama,
      p_snapshot: input.snapshot,
      p_before: input.before ?? null,
    });
    if (error) throw error;
  } catch (err) {
    console.warn("logHistory error:", err);
  }
}
