import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { logHistory } from "../_shared/history.ts";
import { asRaw, optionalText, text } from "../_shared/input.ts";
import { readAllPages } from "../_shared/paged.ts";

const SALE_COLUMNS =
  "id, date, created_at, type, location, items, discount, total, buyer_name, buyer_hp, pelanggan_id, client_ref, created_by_name, stok_adjustments, edit_history";

type Sale = { date: string; created_at: string | null };

function byNewest(a: Sale, b: Sale) {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return (a.created_at ?? "") < (b.created_at ?? "") ? 1 : -1;
}

function trimmedOrNull(value: unknown): string | null {
  const v = optionalText(value);
  return v?.trim() ? v.trim() : null;
}

function fields(input: unknown) {
  const r = asRaw(input);
  return {
    nama: text(r.nama, "Nama pelanggan belum diisi."),
    no_hp: trimmedOrNull(r.no_hp),
    alamat: trimmedOrNull(r.alamat),
  };
}

export async function salesByPelanggan(db: SupabaseClient, input: unknown) {
  const r = asRaw(input);
  const pelangganId = text(r.pelangganId, "Pelanggan tidak valid.");
  const nama = trimmedOrNull(r.nama);
  const rows = await readAllPages<Sale>((from, to) =>
    db
      .from("sales")
      .select(SALE_COLUMNS)
      .eq("pelanggan_id", pelangganId)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to),
  );
  if (!nama) return rows;
  const { data: returs, error } = await db
    .from("sales")
    .select(SALE_COLUMNS)
    .eq("type", "retur")
    .is("pelanggan_id", null)
    .ilike("buyer_name", nama);
  if (error) throw error;
  if (!returs?.length) return rows;
  return [...rows, ...(returs as Sale[])].sort(byNewest);
}

export async function salesByBuyer(db: SupabaseClient, input: unknown) {
  const buyerName = text(asRaw(input).buyerName, "Nama pembeli belum diisi.");
  return readAllPages((from, to) =>
    db
      .from("sales")
      .select(SALE_COLUMNS)
      .ilike("buyer_name", buyerName)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to),
  );
}

export async function addPelanggan(db: SupabaseClient, input: unknown) {
  const now = new Date().toISOString();
  const row = { ...fields(input), created_at: now, updated_at: now };
  const { data, error } = await db.from("pelanggan").insert(row).select().single();
  if (error) throw error;
  const saved = data as { id: string; nama: string };
  await logHistory(db, {
    action: "pelanggan-tambah",
    category: "pelanggan",
    kode: saved.id,
    nama: saved.nama,
    snapshot: saved,
  });
  return saved;
}

async function current(db: SupabaseClient, id: string) {
  const { data } = await db.from("pelanggan").select("*").eq("id", id).maybeSingle();
  return (data ?? null) as Record<string, unknown> | null;
}

export async function updatePelanggan(db: SupabaseClient, input: unknown) {
  const id = text(asRaw(input).id, "Pelanggan tidak valid.");
  const changes = { ...fields(input), updated_at: new Date().toISOString() };
  const before = await current(db, id);
  const { error } = await db.from("pelanggan").update(changes).eq("id", id);
  if (error) throw error;
  await logHistory(db, {
    action: "pelanggan-edit",
    category: "pelanggan",
    kode: id,
    nama: changes.nama,
    snapshot: { id, ...changes },
    before,
  });
  return { id, ...changes };
}

export async function deletePelanggan(db: SupabaseClient, input: unknown) {
  const id = text(asRaw(input).id, "Pelanggan tidak valid.");
  const before = await current(db, id);
  const { error } = await db.from("pelanggan").delete().eq("id", id);
  if (error) throw error;
  await logHistory(db, {
    action: "pelanggan-hapus",
    category: "pelanggan",
    kode: id,
    nama: (before?.nama as string | undefined) ?? "",
    snapshot: null,
    before,
  });
  return { ok: true };
}
