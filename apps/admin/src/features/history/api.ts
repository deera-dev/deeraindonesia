import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { supabase } from "@deera/shared/lib/supabase";
import type { HistoryEntry, HistoryFilter, LogHistoryInput } from "./schema";

export async function logHistory({
  action,
  category = "produk",
  kode,
  nama,
  snapshot,
  before = null,
}: LogHistoryInput): Promise<void> {
  try {
    const { error } = await supabase.rpc("log_history", {
      p_action: action,
      p_category: category,
      p_kode: kode,
      p_nama: nama,
      p_snapshot: snapshot,
      p_before: before,
    });
    if (error) throw error;
  } catch (err) {
    console.warn("logHistory error:", err);
  }
}

export async function fetchHistory({
  dateFrom = null,
  dateTo = null,
  category = "all",
}: HistoryFilter = {}): Promise<HistoryEntry[]> {
  return (
    (await invokeEdgeFunction<HistoryEntry[]>("admin-laporan", "history-list", {
      dateFrom,
      dateTo,
      category,
    })) ?? []
  );
}

export async function fetchHistoryByKode(kode: string | null | undefined): Promise<HistoryEntry[]> {
  if (!kode) return [];
  return (
    (await invokeEdgeFunction<HistoryEntry[]>("admin-laporan", "history-by-kode", { kode })) ?? []
  );
}

export async function deleteHistoryEntry(id: string): Promise<void> {
  await invokeEdgeFunction("admin-laporan", "history-delete", { id });
}
