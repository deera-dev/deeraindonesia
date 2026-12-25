import { supabase } from "@deera/shared/lib/supabase";
import type { StokAdjustment } from "../../shared/types";
import type { CreateKeepInput, KeepFields, KeepOrder } from "./schema";
import { localDateStr } from "./utils";

const TABLE = "keep_orders";

export async function fetchKeepOrders(): Promise<KeepOrder[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("*")
    .in("status", ["aktif", "terkirim"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as KeepOrder[];
}

export async function createKeepOrder({
  items,
  total,
  discount = 0,
  buyerName,
  buyerHp,
  pelangganId,
  location,
  catatan,
  user,
}: CreateKeepInput): Promise<KeepOrder> {
  if (!items?.length) throw new Error("Keranjang kosong, tidak ada yang bisa di-keep.");
  const now = new Date();
  const payload = {
    date: localDateStr(now),
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    location: location ?? null,
    buyer_name: buyerName?.trim() || null,
    buyer_hp: buyerHp?.trim() || null,
    pelanggan_id: pelangganId || null,
    items,
    discount: discount ?? 0,
    total: total ?? 0,
    catatan: catatan?.trim() || null,
    status: "aktif",
    created_by_email: user?.email ?? null,
    created_by_name: user?.name ?? null,
  };
  const { data, error } = await supabase.from(TABLE).insert(payload).select().single();
  if (error) throw error;
  return data as KeepOrder;
}

export async function updateKeepOrder(
  id: string,
  { items, total, discount = 0, buyerName, buyerHp, pelangganId, location }: KeepFields,
): Promise<KeepOrder> {
  if (!id) throw new Error("id keep wajib diisi.");
  if (!items?.length) throw new Error("Keranjang kosong, tidak ada yang bisa di-keep.");
  const { data, error } = await supabase
    .from(TABLE)
    .update({
      updated_at: new Date().toISOString(),
      location: location ?? null,
      buyer_name: buyerName?.trim() || null,
      buyer_hp: buyerHp?.trim() || null,
      pelanggan_id: pelangganId || null,
      items,
      discount: discount ?? 0,
      total: total ?? 0,
    })
    .eq("id", id)
    .eq("status", "aktif")
    .select()
    .single();
  if (error) throw error;
  return data as KeepOrder;
}

async function setStatus(
  id: string,
  status: KeepOrder["status"],
  extra: Record<string, unknown> = {},
): Promise<KeepOrder> {
  if (!id) throw new Error("id keep wajib diisi.");
  const { data, error } = await supabase
    .from(TABLE)
    .update({ status, updated_at: new Date().toISOString(), ...extra })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data as KeepOrder;
}

export const markKeepPaid = (id: string) =>
  setStatus(id, "lunas", { paid_at: new Date().toISOString() });
export const cancelKeep = (id: string) => setStatus(id, "batal");
export const markKeepTerkirim = (
  id: string,
  { stokAdjustments }: { stokAdjustments?: StokAdjustment[] | null },
) =>
  setStatus(id, "terkirim", {
    delivered_at: new Date().toISOString(),
    stok_adjustments: stokAdjustments ?? [],
  });
