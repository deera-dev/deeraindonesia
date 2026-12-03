import { supabase } from "@deera/shared/lib/supabase";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { logHistory } from "../history/api";
import { createJahitCardsForBatch, renameJahitCardsForBatch } from "../produksi-jahit/api";
import { seedHppTemplateBahan } from "../produksi-hpp/api";

export async function fetchBatches() {
  const { data } = await supabase
    .from("produksi_batch")
    .select("*")
    .order("kode_produk", { ascending: false });
  return data ?? [];
}

export async function fetchKaryawanPotong() {
  const { data, error } = await supabase
    .from("karyawan")
    .select("id, nama")
    .eq("tim", "potong")
    .eq("aktif", true)
    .order("nama");
  if (error) throw error;
  return data ?? [];
}

export async function fetchHppTemplate(kodeProduk) {
  if (!kodeProduk) return null;
  const { data } = await supabase
    .from("hpp_template")
    .select("*")
    .eq("kode_produk", kodeProduk)
    .single();
  return data ?? null;
}

export async function resyncBahanDipakai(batch) {
  const template = await fetchHppTemplate(batch.kode_produk);
  if (!template?.bahan_items?.length) {
    throw new Error(
      `Produk ${batch.kode_produk} belum punya Template HPP dengan bahan. Buat Template HPP dulu di menu Produksi HPP, lalu coba sinkronkan lagi.`,
    );
  }

  const bahanDipakai = template.bahan_items.map((b) => ({
    nama_bahan: b.nama_bahan,
    kode_bahan: b.kode_bahan ?? "",
    satuan: b.satuan,
    jumlah: Math.round((Number(b.qty_per_baju) || 0) * batch.total_kain * 100) / 100,
  }));

  const { error } = await supabase
    .from("produksi_batch")
    .update({
      bahan_dipakai: bahanDipakai,
      hpp_snapshot: batch.hpp_snapshot ?? template,
      hpp_per_item: batch.hpp_per_item > 0 ? batch.hpp_per_item : (template.total_hpp ?? 0),
    })
    .eq("id", batch.id);
  if (error) throw new Error(error.message);

  logHistory({
    action: "batch-produksi",
    category: "produksi",
    kode: batch.kode_produk,
    nama: batch.nama_produk,
    snapshot: { batch_no: batch.batch_no, bahan_dipakai: bahanDipakai, sinkronisasi: true },
  }).catch(() => {});

  return bahanDipakai;
}

export async function deleteBatchAndProduct(batch) {
  const kode = batch.kode_produk;
  await supabase.from("produksi_batch").delete().eq("kode_produk", kode);
  await supabase.from("expected_stok").delete().eq("kode", kode);
  await supabase.from("hpp_template").delete().eq("kode_produk", kode);
  await supabase.from("stok_warna").delete().eq("kode", kode);
  await supabase.from("products").delete().eq("kode", kode);
  logHistory({
    action: "hapus",
    category: "produk",
    kode,
    nama: batch.nama_produk ?? kode,
    snapshot: { kode, sumber: "produksi" },
  }).catch(() => {});
}

async function saveEntry({
  kode,
  nama,
  bahan,
  activeVariants,
  warnaList,
  sizes,
  totalKain,
  template,
  batchNo,
  tanggal,
  catatan,
  upahJahit,
  tukangPotongId,
  tukangPotongNama,
  bahanList,
}) {
  const bahanDipakai =
    template?.bahan_items?.map((b) => ({
      nama_bahan: b.nama_bahan,
      kode_bahan: b.kode_bahan ?? "",
      satuan: b.satuan,
      jumlah: Math.round((Number(b.qty_per_baju) || 0) * totalKain * 100) / 100,
    })) ?? [];

  const { error: prodErr } = await supabase.from("products").upsert(
    {
      kode,
      nama,
      bahan: bahan || null,
      hpp: template?.total_hpp ?? 0,
      variants: activeVariants.map((v) => ({ size: v.size, harga: 0, ld: v.ld, pb: v.pb })),
      warna: warnaList.length > 0 ? warnaList : [],
    },
    { onConflict: "kode" },
  );
  if (prodErr) throw new Error(prodErr.message);

  const { data: insertedBatch, error: batchErr } = await supabase
    .from("produksi_batch")
    .insert({
      batch_no: batchNo,
      kode_produk: kode,
      nama_produk: nama,
      tanggal_produksi: tanggal,
      total_kain: totalKain,
      sizes,
      bahan_dipakai: bahanDipakai,
      hpp_snapshot: template ?? null,
      hpp_per_item: template?.total_hpp ?? 0,
      catatan,
      upah_jahit: Number(upahJahit) || 0,
      tukang_potong_id: tukangPotongId || null,
      tukang_potong_nama: tukangPotongNama || null,
    })
    .select("id")
    .single();
  if (batchErr) throw new Error(batchErr.message);

  // BUG FIX (Desember 2026, laporan admin: "kode 108 ga ada di Kanban
  // Jahit padahal di produksi ada") — sebelumnya fire-and-forget, gagal
  // cuma console.warn jadi admin baru sadar beberapa hari kemudian.
  // Batch & produk TETAP dianggap berhasil disimpan (itu bagian yang
  // penting), tapi kegagalan kartu jahit sekarang dikembalikan supaya
  // UI bisa kasih tahu admin saat itu juga.
  let jahitCardsError = null;
  try {
    await createJahitCardsForBatch({ batchId: insertedBatch?.id, kode, nama, sizes });
  } catch (err) {
    jahitCardsError = err;
    console.warn("createJahitCardsForBatch error:", err);
  }

  const expectedRows = [];
  for (const sz of sizes) {
    for (const w of sz.warna ?? []) {
      expectedRows.push({ kode, size: sz.size, warna: w.warna, expected_qty: w.qty });
    }
  }
  if (expectedRows.length > 0) {
    const { error: expErr } = await supabase
      .from("expected_stok")
      .upsert(expectedRows, { onConflict: "kode,size,warna" });
    if (expErr) throw new Error(expErr.message);
  }

  logHistory({
    action: "batch-produksi",
    category: "produksi",
    kode,
    nama,
    snapshot: { batch_no: batchNo, tanggal, total_kain: totalKain, sizes, catatan },
  }).catch(() => {});

  if (bahanList?.length) {
    try {
      await seedHppTemplateBahan(kode, bahanList);
    } catch (err) {
      console.warn("seedHppTemplateBahan error:", err);
    }
  }

  return { jahitCardsError };
}

export async function createBatches(entries, shared) {
  const failures = [];
  for (const entry of entries) {
    const { jahitCardsError } = await saveEntry({ ...entry, ...shared });
    if (jahitCardsError) failures.push(entry.kode);
  }
  return { failures };
}

function deriveProductFieldsFromSizes(sizes) {
  const variants = (sizes ?? []).map((s) => {
    const preset = SIZE_PRESETS.find((p) => p.size === s.size);
    return { size: s.size, harga: 0, ld: preset?.ld ?? 0, pb: preset?.pb ?? 0 };
  });
  const warnaSet = new Set();
  for (const s of sizes ?? []) {
    for (const w of s.warna ?? []) {
      if (w.warna && w.warna !== "_") warnaSet.add(w.warna);
    }
  }
  return { variants, warna: [...warnaSet] };
}

async function ensureProductForKode({ kode, initial, nama, sizes, kodeChanged }) {
  if (kodeChanged) {
    const { data: clash } = await supabase
      .from("products")
      .select("kode")
      .eq("kode", kode)
      .maybeSingle();
    if (clash) {
      throw new Error(`Kode produk "${kode}" sudah dipakai produk lain — pilih kode lain.`);
    }

    const { data: renamed, error: renameErr } = await supabase
      .from("products")
      .update({ kode })
      .eq("kode", initial.kode_produk)
      .select("kode");
    if (renameErr) throw new Error(renameErr.message);

    if (!renamed || renamed.length === 0) {
      const { variants, warna } = deriveProductFieldsFromSizes(sizes);
      const { error: insErr } = await supabase
        .from("products")
        .insert({ kode, nama, variants, warna });
      if (insErr) throw new Error(insErr.message);
    }
  } else {
    const { data: existing } = await supabase
      .from("products")
      .select("kode")
      .eq("kode", kode)
      .maybeSingle();
    if (!existing) {
      const { variants, warna } = deriveProductFieldsFromSizes(sizes);
      const { error: insErr } = await supabase
        .from("products")
        .upsert({ kode, nama, variants, warna }, { onConflict: "kode" });
      if (insErr) throw new Error(insErr.message);
    }
  }
}

export async function updateBatch(payload, extraEntries, shared) {
  const {
    initial,
    kode,
    nama,
    tanggal,
    totalKain,
    sizes,
    bahanDipakai,
    batchNo,
    catatan,
    upahJahit,
    tukangPotongId,
    tukangPotongNama,
  } = payload;
  const kodeChanged = kode !== initial.kode_produk;
  const extraFailures = [];

  await ensureProductForKode({ kode, initial, nama, sizes, kodeChanged });

  const { error: batchErr } = await supabase
    .from("produksi_batch")
    .update({
      batch_no: batchNo,
      kode_produk: kode,
      nama_produk: nama,
      tanggal_produksi: tanggal,
      total_kain: totalKain,
      sizes,
      bahan_dipakai: bahanDipakai,
      catatan,
      upah_jahit: Number(upahJahit) || 0,
      tukang_potong_id: tukangPotongId || null,
      tukang_potong_nama: tukangPotongNama || null,
    })
    .eq("id", initial.id);
  if (batchErr) throw new Error(batchErr.message);

  // BUG FIX (Desember 2026) — lihat catatan sama di saveEntry().
  let jahitCardsError = null;
  try {
    await createJahitCardsForBatch({ batchId: initial.id, kode, nama, sizes });
  } catch (err) {
    jahitCardsError = err;
    console.warn("createJahitCardsForBatch error:", err);
  }

  if (kodeChanged) {
    renameJahitCardsForBatch({ batchId: initial.id, kode, nama }).catch((err) =>
      console.warn("renameJahitCardsForBatch error:", err),
    );
    await supabase.from("expected_stok").delete().eq("kode", initial.kode_produk);
  }

  const expectedRows = [];
  for (const sz of sizes) {
    for (const w of sz.warna ?? []) {
      expectedRows.push({ kode, size: sz.size, warna: w.warna, expected_qty: w.qty });
    }
  }
  if (expectedRows.length > 0) {
    await supabase.from("expected_stok").upsert(expectedRows, { onConflict: "kode,size,warna" });
  }

  // BUG FIX (Desember 2026) — extraEntries (produk tambahan yang
  // ditambah lewat "Tambah Produk ke Batch Ini" saat edit) sebelumnya
  // diterima parameter ini tapi tidak pernah disimpan sama sekali.
  for (const entry of extraEntries ?? []) {
    const { jahitCardsError: extraErr } = await saveEntry({ ...entry, ...shared });
    if (extraErr) extraFailures.push(entry.kode);
  }

  logHistory({
    action: "batch-produksi",
    category: "produksi",
    kode,
    nama,
    snapshot: { batch_no: batchNo, tanggal, total_kain: totalKain, sizes, catatan, edit: true },
    before: {
      batch_no: initial.batch_no,
      kode_produk: initial.kode_produk,
      tanggal: initial.tanggal_produksi,
    },
  }).catch(() => {});

  return { jahitCardsError, extraFailures };
}
