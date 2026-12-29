import { supabase } from "@deera/shared/lib/supabase";
import { markTokoVisitedInActiveTrips } from "../../ngorder-jadwal/api";
import type { KunjunganPatch, TokoKunjungan } from "../schema";

function isBlankKunjungan(row: TokoKunjungan): boolean {
  return row.status === "rencana" && !row.hasil?.trim() && !row.request?.trim() && !row.kesan;
}

export async function fetchRencana(): Promise<TokoKunjungan[]> {
  const { data, error } = await supabase
    .from("toko_kunjungan")
    .select("*")
    .eq("aktif", true)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function fetchKunjunganToko(tokoId: string): Promise<TokoKunjungan[]> {
  const { data, error } = await supabase
    .from("toko_kunjungan")
    .select("*")
    .eq("toko_id", tokoId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).filter((r) => !isBlankKunjungan(r));
}

export async function addRencana({ tokoIds }: { tokoIds: string[] }): Promise<TokoKunjungan[]> {
  const ids = [...new Set(tokoIds ?? [])].filter(Boolean);
  if (!ids.length) return [];
  const { data, error } = await supabase.rpc("add_rencana_kunjungan", { p_toko_ids: ids });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function removeRencana(rows: TokoKunjungan[]): Promise<void> {
  const list = (rows ?? []).filter(Boolean);
  const blank = list.filter(isBlankKunjungan).map((r) => r.id);
  const keep = list.filter((r) => !isBlankKunjungan(r)).map((r) => r.id);
  if (!blank.length && !keep.length) return;
  const { error } = await supabase.rpc("remove_rencana_kunjungan", {
    p_blank_ids: blank,
    p_keep_ids: keep,
  });
  if (error) throw new Error(error.message);
}

export async function updateKunjungan({
  row,
  patch,
}: {
  row: TokoKunjungan;
  patch: KunjunganPatch;
}): Promise<TokoKunjungan> {
  if (!row?.id) throw new Error("Kunjungan tidak ditemukan.");
  const { data, error } = await supabase.rpc("update_kunjungan", {
    p_id: row.id,
    p_patch: patch,
  });
  if (error) throw new Error(error.message);
  if (data.status === "selesai") {
    markTokoVisitedInActiveTrips(data.toko_id).catch((err: unknown) =>
      console.warn("markTokoVisitedInActiveTrips error:", err),
    );
  }
  return data;
}

export async function markTokoVisitedViaTrip(
  tokoId: string | null | undefined,
): Promise<TokoKunjungan | null> {
  if (!tokoId) return null;
  const { data: existing, error: fetchErr } = await supabase
    .from("toko_kunjungan")
    .select("*")
    .eq("toko_id", tokoId)
    .eq("aktif", true)
    .maybeSingle();
  if (fetchErr) throw fetchErr;

  if (existing) {
    if (existing.status === "selesai") return existing;
    return updateKunjungan({ row: existing, patch: { status: "selesai" } });
  }

  const { data, error } = await supabase.rpc("create_kunjungan_selesai", {
    p_toko_id: tokoId,
  });
  if (error) throw new Error(error.message);
  return data;
}

export function subscribeNgorder(
  onChange: (
    kind: "kunjungan" | "toko",
    payload: { new?: { toko_id?: string }; old?: { toko_id?: string } },
  ) => void,
): () => void {
  const channel = supabase
    .channel("ngorder-kunjungan")
    .on("postgres_changes", { event: "*", schema: "public", table: "toko_kunjungan" }, (p) =>
      onChange("kunjungan", p as never),
    )
    .on("postgres_changes", { event: "*", schema: "public", table: "toko" }, (p) =>
      onChange("toko", p as never),
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
