import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { asRaw, date, optionalText, text } from "../_shared/input.ts";

const TABLE = "keep_orders";

function trimmedOrNull(value: unknown): string | null {
  const v = optionalText(value);
  return v?.trim() ? v.trim() : null;
}

function amount(value: unknown, label: string): number {
  if (value == null) return 0;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`${label} tidak valid.`);
  }
  return value;
}

function location(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") throw new Error("Lokasi tidak valid.");
  return value;
}

function keepFields(input: unknown) {
  const r = asRaw(input);
  if (!Array.isArray(r.items) || r.items.length === 0) {
    throw new Error("Keranjang kosong, tidak ada yang bisa di-keep.");
  }
  return {
    location: location(r.location),
    buyer_name: trimmedOrNull(r.buyerName),
    buyer_hp: trimmedOrNull(r.buyerHp),
    pelanggan_id: trimmedOrNull(r.pelangganId),
    items: r.items,
    discount: amount(r.discount, "Diskon"),
    total: amount(r.total, "Total"),
  };
}

function keepId(input: unknown): string {
  return text(asRaw(input).id, "id keep wajib diisi.");
}

function cashierName(user: { email?: string | null; user_metadata?: Record<string, unknown> }) {
  const fromMeta = user.user_metadata?.full_name;
  const name =
    typeof fromMeta === "string" && fromMeta.trim()
      ? fromMeta
      : ((user.email ?? "").split("@")[0] ?? "");
  return name ? name.toUpperCase() : "-";
}

export async function listKeep(db: SupabaseClient) {
  const { data, error } = await db
    .from(TABLE)
    .select("*")
    .in("status", ["aktif", "terkirim"])
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createKeep(db: SupabaseClient, input: unknown) {
  const r = asRaw(input);
  const { data: auth } = await db.auth.getUser();
  const user = auth.user;
  const now = new Date().toISOString();
  const row = {
    ...keepFields(input),
    date: date(r.date),
    created_at: now,
    updated_at: now,
    catatan: trimmedOrNull(r.catatan),
    status: "aktif",
    created_by_email: user?.email ?? null,
    created_by_name: user ? cashierName(user) : null,
  };
  const { data, error } = await db.from(TABLE).insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function updateKeep(db: SupabaseClient, input: unknown) {
  const id = keepId(input);
  const { data, error } = await db
    .from(TABLE)
    .update({ ...keepFields(input), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "aktif")
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function setStatus(
  db: SupabaseClient,
  id: string,
  status: string,
  extra: Record<string, unknown> = {},
) {
  const now = new Date().toISOString();
  const { data, error } = await db
    .from(TABLE)
    .update({ status, updated_at: now, ...extra })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function markPaid(db: SupabaseClient, input: unknown) {
  return setStatus(db, keepId(input), "lunas", { paid_at: new Date().toISOString() });
}

export async function cancelKeep(db: SupabaseClient, input: unknown) {
  return setStatus(db, keepId(input), "batal");
}

export async function markDelivered(db: SupabaseClient, input: unknown) {
  const r = asRaw(input);
  const adjustments = r.stokAdjustments ?? [];
  if (!Array.isArray(adjustments)) throw new Error("Perubahan stok tidak valid.");
  return setStatus(db, keepId(input), "terkirim", {
    delivered_at: new Date().toISOString(),
    stok_adjustments: adjustments,
  });
}
