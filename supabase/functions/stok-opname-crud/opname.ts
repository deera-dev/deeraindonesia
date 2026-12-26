import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { getActor } from "../_shared/actor.ts";
import { asRaw, text } from "../_shared/input.ts";
import { readAllPages } from "../_shared/paged.ts";

type Row = Record<string, unknown>;

const LOCATIONS = ["gudang", "cideng", "tegalgubug", "ngorder", "semua"];

async function rows(query: PromiseLike<{ data: unknown; error: unknown }>) {
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Row[];
}

async function rpc<T>(db: SupabaseClient, name: string, args: Row | undefined, empty: T) {
  const { data, error } = await db.rpc(name, args);
  if (error) throw error;
  return (data ?? empty) as T;
}

function location(value: unknown) {
  if (typeof value !== "string" || !LOCATIONS.includes(value)) {
    throw new Error("Lokasi tidak valid.");
  }
  return value;
}

export function allStokWarna(db: SupabaseClient) {
  return readAllPages<Row>((from, to) =>
    db.from("stok_warna").select("*").order("id").range(from, to),
  ).catch(() => [] as Row[]);
}

export const jahitDikerjakan = (db: SupabaseClient) =>
  rows(db.from("v_jahit_dikerjakan").select("*"));

export const cycleChecked = (db: SupabaseClient) =>
  rows(db.from("cycle_count_checked").select("*"));

export function cycleKategori(db: SupabaseClient, raw: unknown) {
  const days = asRaw(raw).days;
  return rpc(db, "get_cycle_count_kategori", { p_days: typeof days === "number" ? days : 90 }, {});
}

export async function markCycleChecked(db: SupabaseClient, raw: unknown) {
  const pairs = asRaw(raw).pairs;
  if (!Array.isArray(pairs) || pairs.length === 0) return { ok: true };
  const now = new Date().toISOString();
  const upsert = pairs.map((p) => {
    const r = asRaw(p);
    return {
      kode: text(r.kode, "Kode produk wajib diisi."),
      location: text(r.location, "Lokasi tidak valid."),
      checked_at: now,
    };
  });
  const { error } = await db
    .from("cycle_count_checked")
    .upsert(upsert, { onConflict: "kode,location" });
  if (error) console.warn("[markCycleChecked] gagal catat cycle_count_checked:", error);
  return { ok: !error };
}

export function planOverflow(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  if (!Array.isArray(r.changes) || r.changes.length === 0) {
    return Promise.resolve({ overflow: false, sizes: [] });
  }
  return rpc(
    db,
    "plan_opname_overflow",
    { p_kode: text(r.kode, "Kode produk wajib diisi."), p_loc: r.loc, p_changes: r.changes },
    { overflow: false, sizes: [] },
  );
}

export function checkSemua(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  if (!Array.isArray(r.rows) || r.rows.length === 0) return Promise.resolve({ over: [] });
  return rpc(
    db,
    "check_stok_semua",
    { p_kode: text(r.kode, "Kode produk wajib diisi."), p_rows: r.rows },
    { over: [] },
  );
}

export const bukuPotongan = (db: SupabaseClient) =>
  rpc(db, "get_buku_potongan", undefined, { rows: {}, sizes: {}, kodes: {} });

export const countedList = (db: SupabaseClient) =>
  rows(db.from("stok_opname_counted").select("location, kode, selisih, checked_at"));

export async function countedMark(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const actor = await getActor(db);
  const { error } = await db.from("stok_opname_counted").upsert(
    {
      location: location(r.location),
      kode: text(r.kode, "Kode produk wajib diisi."),
      selisih: typeof r.selisih === "number" ? r.selisih : null,
      checked_by_email: actor.email,
      checked_by_name: actor.name,
      checked_at: new Date().toISOString(),
    },
    { onConflict: "location,kode" },
  );
  if (error) throw error;
  return { ok: true };
}

export async function countedReset(db: SupabaseClient, raw: unknown) {
  const loc = location(asRaw(raw).location);
  const { error } = await db.from("stok_opname_counted").delete().eq("location", loc);
  if (error) throw error;
  return { ok: true };
}
