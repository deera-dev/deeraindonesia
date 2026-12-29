import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { logHistory } from "../_shared/history.ts";
import { asRaw } from "../_shared/input.ts";

type Row = Record<string, unknown>;

const TABLES = ["bahan_pembelian", "bahan_pinjam"];

function table(value: unknown) {
  if (typeof value !== "string" || !TABLES.includes(value)) {
    throw new Error("Jenis bahan tidak dikenal.");
  }
  return value;
}

function id(value: unknown) {
  if ((typeof value !== "string" && typeof value !== "number") || value === "") {
    throw new Error("Data bahan tidak ditemukan.");
  }
  return value;
}

export async function bahanItems(db: SupabaseClient, raw: unknown) {
  const { data } = await db
    .from(table(asRaw(raw).table))
    .select("*")
    .order("tanggal", { ascending: false });
  return data ?? [];
}

export async function saveBahan(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const t = table(r.table);
  const meta = asRaw(r.meta);
  const editing = r.editing ? asRaw(r.editing) : null;
  const payload = r.payload;
  if (Array.isArray(payload)) {
    const { error } = await db.from(t).insert(payload.map((p) => ({ ...asRaw(p), ...meta })));
    if (error) throw error;
  } else if (editing) {
    const { error } = await db
      .from(t)
      .update({ ...asRaw(payload), ...meta })
      .eq("id", id(editing.id));
    if (error) throw error;
  } else {
    const { error } = await db.from(t).insert({ ...asRaw(payload), ...meta });
    if (error) throw error;
  }
  const first = Array.isArray(payload) ? asRaw(payload[0]) : asRaw(payload);
  await logHistory(db, {
    action: r.activeTab === "pinjam" ? "bahan-pinjam" : "bahan-beli",
    category: "produksi",
    kode: String(first.kode_bahan ?? editing?.kode_bahan ?? ""),
    nama: String(first.nama_bahan ?? editing?.nama_bahan ?? ""),
    snapshot: Array.isArray(payload) ? { bulk: payload.length } : payload,
    before: editing ? { ...editing } : undefined,
  });
  return { ok: true };
}

export async function toggleLunas(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const item = asRaw(r.item);
  const next = item.status_bayar === "lunas" ? "belum" : "lunas";
  await db.from(table(r.table)).update({ status_bayar: next }).eq("id", id(item.id));
  return next;
}

export async function deleteBahan(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const item = asRaw(r.item);
  await db.from(table(r.table)).delete().eq("id", id(item.id));
  await logHistory(db, {
    action: "bahan-hapus",
    category: "produksi",
    kode: String(item.kode_bahan ?? ""),
    nama: String(item.nama_bahan ?? ""),
    snapshot: { ...item, sumber: r.activeTab },
  });
  return { ok: true };
}

export async function stokBahan(db: SupabaseClient) {
  const { data } = await db.from("v_stok_bahan").select("*").order("nama_bahan");
  return data ?? [];
}

const norm = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toLowerCase();

export async function detectDupes(db: SupabaseClient, raw: unknown) {
  const { data, error } = await db
    .from(table(asRaw(raw).table))
    .select("*")
    .order("tanggal", { ascending: false });
  if (error || !data) return [];
  const map: Record<string, Row[]> = {};
  for (const row of data as Row[]) {
    const key = [
      norm(row.nama_bahan),
      norm(row.kode_bahan),
      norm(row.satuan),
      row.tanggal ?? "",
    ].join("|");
    (map[key] ??= []).push(row);
  }
  return Object.values(map).filter((g) => g.length > 1);
}

export async function mergeDupes(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const t = table(r.table);
  const groups = Array.isArray(r.groups) ? r.groups : [];
  let errors = 0;
  for (const group of groups) {
    const rows = (Array.isArray(group) ? group : []).map(asRaw);
    if (rows.length < 2) continue;
    const sorted = [...rows].sort((a, b) => (String(a.id) > String(b.id) ? 1 : -1));
    const { error } = await db.rpc("merge_bahan_dupe_group", {
      p_table: t,
      p_master_id: sorted[0]!.id,
      p_dupe_ids: sorted.slice(1).map((x) => x.id),
      p_jumlah: rows.reduce((s, x) => s + Number(x.jumlah ?? 0), 0),
      p_total_harga: rows.reduce((s, x) => s + Number(x.total_harga ?? 0), 0),
    });
    if (error) errors++;
  }
  return errors;
}
