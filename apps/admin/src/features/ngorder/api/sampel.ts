import { supabase } from "@deera/shared/lib/supabase";
import type { CreateKirimanInput, ItemStatus, SampelKirimanItem } from "../schema";

export async function fetchTokoItems(tokoId: string): Promise<SampelKirimanItem[]> {
  const { data, error } = await supabase
    .from("sampel_kiriman_item")
    .select("*, sampel_kiriman(tanggal, catatan)")
    .eq("toko_id", tokoId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createKiriman({
  tokoId,
  tanggal,
  catatan,
  items,
}: CreateKirimanInput): Promise<unknown> {
  if (!tokoId) throw new Error("Toko wajib dipilih.");
  if (!items?.length) throw new Error("Pilih minimal satu produk untuk dikirim.");

  const { data, error } = await supabase.rpc("create_kiriman", {
    p_toko_id: tokoId,
    p_tanggal: tanggal || new Date().toISOString().slice(0, 10),
    p_catatan: catatan?.trim() || null,
    p_items: items.map((it) => ({ kode: it.kode, nama: it.nama ?? null })),
  });
  if (error) throw new Error(error.message);

  return data;
}

export async function updateItemStatus(
  itemId: string,
  status: ItemStatus,
): Promise<SampelKirimanItem> {
  const { data, error } = await supabase
    .from("sampel_kiriman_item")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", itemId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
