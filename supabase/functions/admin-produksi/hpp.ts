import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { logHistory } from "../_shared/history.ts";
import { asRaw, text } from "../_shared/input.ts";

type Row = Record<string, unknown>;

export async function hppTemplates(db: SupabaseClient) {
  const { data } = await db
    .from("hpp_template")
    .select("*")
    .order("kode_produk", { ascending: false });
  return data ?? [];
}

export async function hppConfig(db: SupabaseClient) {
  const { data } = await db.from("hpp_config").select("*");
  const map: Record<string, unknown> = {};
  for (const r of (data ?? []) as Row[]) map[String(r.key)] = r.nilai;
  return map;
}

export async function hppConfigRows(db: SupabaseClient) {
  const { data } = await db.from("hpp_config").select("*").order("key");
  return data ?? [];
}

const BAHAN_COLUMNS = "id,nama_bahan,kode_bahan,satuan,harga_satuan,jumlah";

export async function bahanOptions(db: SupabaseClient) {
  const [{ data: beli }, { data: pinjam }] = await Promise.all([
    db.from("bahan_pembelian").select(BAHAN_COLUMNS).order("nama_bahan"),
    db.from("bahan_pinjam").select(BAHAN_COLUMNS).order("nama_bahan"),
  ]);
  const label = (prefix: string, r: Row) =>
    `[${prefix}] ${r.nama_bahan}${r.kode_bahan ? ` (${r.kode_bahan})` : ""}`;
  return [
    ...((beli ?? []) as Row[]).map((r) => ({ ...r, _type: "beli", _label: label("Beli", r) })),
    ...((pinjam ?? []) as Row[]).map((r) => ({
      ...r,
      _type: "pinjam",
      _label: label("Pinjam", r),
    })),
  ];
}

export async function saveTemplates(db: SupabaseClient, raw: unknown) {
  const payloads = asRaw(raw).payloads;
  if (!Array.isArray(payloads)) throw new Error("Data template HPP tidak valid.");
  for (const item of payloads) {
    const p = asRaw(item);
    const { error } = await db.rpc("save_hpp_template", {
      p_kode_produk: text(p.kode_produk, "Kode produk wajib diisi."),
      p_bahan_items: p.bahan_items,
      p_upah_jahit: p.upah_jahit,
      p_bordir: p.bordir,
      p_biaya_studio: p.biaya_studio,
      p_jumlah_baju_studio: p.jumlah_baju_studio,
      p_kancing_qty: p.kancing_qty,
      p_kancing_extra: p.kancing_extra,
      p_catatan: p.catatan,
      p_config_snapshot: p.config_snapshot,
      p_total_hpp: p.total_hpp,
    });
    if (error) throw new Error(error.message);
  }
  return payloads.length;
}

export async function deleteTemplate(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const id = text(r.id, "Template HPP tidak ditemukan.");
  await db.from("hpp_template").delete().eq("id", id);
  const kode = typeof r.kode_produk === "string" ? r.kode_produk : "";
  await logHistory(db, {
    action: "hpp-hapus",
    category: "produksi",
    kode,
    nama: kode,
    snapshot: { total_hpp: r.total_hpp },
  });
  return { ok: true };
}

export async function seedTemplateBahan(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const kodeProduk = typeof r.kodeProduk === "string" ? r.kodeProduk : "";
  const bahanList = Array.isArray(r.bahanList) ? r.bahanList.map(asRaw) : [];
  if (!kodeProduk || bahanList.length === 0) return { seeded: false };
  const { data: existing } = await db
    .from("hpp_template")
    .select("id")
    .eq("kode_produk", kodeProduk)
    .maybeSingle();
  if (existing) return { seeded: false };
  const bahan_items = bahanList.map((b, i) => ({
    bahan_id: b.id,
    bahan_type: b._type,
    nama_bahan: b.nama_bahan,
    kode_bahan: b.kode_bahan ?? "",
    satuan: b.satuan,
    harga_satuan: Number(b.harga_satuan) || 0,
    jenis: i === 0 ? "motif" : "tambahan",
    qty_dipakai: "",
    satuan_ukur: b.satuan,
    untuk_n_baju: "",
    warna_qtys: [],
    qty_per_baju: 0,
    subtotal: 0,
  }));
  const { error } = await db
    .from("hpp_template")
    .insert({ kode_produk: kodeProduk, bahan_items, total_hpp: 0 });
  if (error) throw error;
  return { seeded: true };
}

export async function saveConfigValue(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  if (typeof r.nilai !== "number") throw new Error("Nilai harus berupa angka.");
  const { error } = await db.rpc("save_hpp_config_value", {
    p_key: text(r.key, "Pengaturan tidak ditemukan."),
    p_nilai: r.nilai,
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}
