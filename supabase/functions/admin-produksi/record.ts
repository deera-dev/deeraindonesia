import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { logHistory } from "../_shared/history.ts";
import { asRaw, text } from "../_shared/input.ts";

type Row = Record<string, unknown>;
type BahanItem = {
  nama_bahan?: unknown;
  kode_bahan?: unknown;
  satuan?: unknown;
  qty_per_baju?: unknown;
};

const SIZE_PRESETS: Record<string, { ld: number; pb: number }> = {
  Midi: { ld: 110, pb: 130 },
  "Midi Jumbo": { ld: 120, pb: 130 },
  Gamis: { ld: 110, pb: 140 },
  "Gamis Jumbo": { ld: 120, pb: 140 },
  "Super Jumbo": { ld: 130, pb: 140 },
};

export function bahanDipakai(items: unknown, totalKain: number) {
  return ((Array.isArray(items) ? items : []) as BahanItem[]).map((b) => ({
    nama_bahan: b.nama_bahan,
    kode_bahan: b.kode_bahan ?? "",
    satuan: b.satuan,
    jumlah: Math.round((Number(b.qty_per_baju) || 0) * totalKain * 100) / 100,
  }));
}

export function fallbackProductFields(sizes: unknown) {
  const list = (Array.isArray(sizes) ? sizes : []).map(asRaw);
  const variants = list.map((s) => {
    const preset = SIZE_PRESETS[String(s.size)];
    return { size: s.size, harga: 0, ld: preset?.ld ?? 0, pb: preset?.pb ?? 0 };
  });
  const warna = new Set<string>();
  for (const s of list) {
    for (const w of (Array.isArray(s.warna) ? s.warna : []).map(asRaw)) {
      if (typeof w.warna === "string" && w.warna && w.warna !== "_") warna.add(w.warna);
    }
  }
  return { variants, warna: [...warna] };
}

export async function batches(db: SupabaseClient) {
  const { data } = await db
    .from("produksi_batch")
    .select("*")
    .order("kode_produk", { ascending: false });
  return data ?? [];
}

export async function karyawanPotong(db: SupabaseClient) {
  const { data, error } = await db
    .from("karyawan")
    .select("id, nama")
    .eq("tim", "potong")
    .eq("aktif", true)
    .order("nama");
  if (error) throw error;
  return data ?? [];
}

export async function hppTemplate(db: SupabaseClient, raw: unknown) {
  const kode = asRaw(raw).kode;
  if (typeof kode !== "string" || !kode) return null;
  const { data } = await db.from("hpp_template").select("*").eq("kode_produk", kode).single();
  return data ?? null;
}

export async function resyncBahan(db: SupabaseClient, raw: unknown) {
  const batch = asRaw(asRaw(raw).batch);
  const kode = text(batch.kode_produk, "Batch tidak ditemukan.");
  const id = text(batch.id, "Batch tidak ditemukan.");
  const template = (await hppTemplate(db, { kode })) as Row | null;
  const items = template?.bahan_items;
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error(
      `Produk ${kode} belum punya Template HPP dengan bahan. Buat Template HPP dulu di menu Produksi HPP, lalu coba sinkronkan lagi.`,
    );
  }
  const dipakai = bahanDipakai(items, Number(batch.total_kain) || 0);
  const hppPerItem = Number(batch.hpp_per_item) || 0;
  const { error } = await db
    .from("produksi_batch")
    .update({
      bahan_dipakai: dipakai,
      hpp_snapshot: batch.hpp_snapshot ?? template,
      hpp_per_item: hppPerItem > 0 ? hppPerItem : (template?.total_hpp ?? 0),
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  await logHistory(db, {
    action: "batch-produksi",
    category: "produksi",
    kode,
    nama: String(batch.nama_produk ?? ""),
    snapshot: { batch_no: batch.batch_no, bahan_dipakai: dipakai, sinkronisasi: true },
  });
  return dipakai;
}

export async function createBatch(db: SupabaseClient, raw: unknown) {
  const e = asRaw(raw);
  const template = e.template ? asRaw(e.template) : null;
  const totalKain = Number(e.totalKain) || 0;
  const variants = (Array.isArray(e.activeVariants) ? e.activeVariants : []).map(asRaw);
  const warnaList = Array.isArray(e.warnaList) ? e.warnaList : [];
  const { data, error } = await db.rpc("create_produksi_batch", {
    p_kode: text(e.kode, "Kode produk wajib diisi."),
    p_nama: e.nama ?? null,
    p_bahan: e.bahan || null,
    p_variants: variants.map((v) => ({ size: v.size, harga: 0, ld: v.ld, pb: v.pb })),
    p_warna: warnaList,
    p_hpp: template?.total_hpp ?? 0,
    p_batch_no: e.batchNo ?? null,
    p_tanggal: e.tanggal ?? null,
    p_total_kain: totalKain,
    p_sizes: e.sizes ?? [],
    p_bahan_dipakai: bahanDipakai(template?.bahan_items, totalKain),
    p_hpp_snapshot: template ?? null,
    p_hpp_per_item: template?.total_hpp ?? 0,
    p_catatan: e.catatan ?? null,
    p_upah_jahit: Number(e.upahJahit) || 0,
    p_tukang_potong_id: e.tukangPotongId || null,
    p_tukang_potong_nama: e.tukangPotongNama || null,
  });
  if (error) throw new Error(error.message);
  const batchId = (data as Row | null)?.id;
  if (typeof e.sampelId === "string" && e.sampelId && typeof batchId === "string") {
    await linkSampel(db, batchId, e.sampelId, String(e.kode));
  }
  return data;
}

async function linkSampel(db: SupabaseClient, batchId: string, sampelId: string, kode: string) {
  const { error } = await db
    .from("produksi_batch")
    .update({ sampel_id: sampelId })
    .eq("id", batchId);
  if (error) {
    console.warn("link batch ke rencana gagal:", error.message);
    return;
  }
  await db.from("sampel").update({ kode_produk: kode }).eq("id", sampelId).is("kode_produk", null);
}

export async function updateBatch(db: SupabaseClient, raw: unknown) {
  const p = asRaw(raw);
  const initial = asRaw(p.initial);
  const { variants, warna } = fallbackProductFields(p.sizes);
  const { error } = await db.rpc("update_produksi_batch", {
    p_batch_id: text(initial.id, "Batch tidak ditemukan."),
    p_initial_kode: initial.kode_produk ?? null,
    p_kode: text(p.kode, "Kode produk wajib diisi."),
    p_nama: p.nama ?? null,
    p_tanggal: p.tanggal ?? null,
    p_total_kain: Number(p.totalKain) || 0,
    p_sizes: p.sizes ?? [],
    p_bahan_dipakai: p.bahanDipakai ?? [],
    p_batch_no: p.batchNo ?? null,
    p_catatan: p.catatan ?? null,
    p_upah_jahit: Number(p.upahJahit) || 0,
    p_tukang_potong_id: p.tukangPotongId || null,
    p_tukang_potong_nama: p.tukangPotongNama || null,
    p_fallback_variants: variants,
    p_fallback_warna: warna,
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}
