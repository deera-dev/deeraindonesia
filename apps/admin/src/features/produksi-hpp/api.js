import { supabase } from "@deera/shared/lib/supabase";
import { logHistory } from "../history/api";

export async function fetchHppTemplates() {
  const { data } = await supabase
    .from("hpp_template")
    .select("*")
    .order("kode_produk", { ascending: false });
  return data ?? [];
}

export async function fetchHppConfig() {
  const { data } = await supabase.from("hpp_config").select("*");
  const map = {};
  for (const r of data ?? []) map[r.key] = r.nilai;
  return map;
}

export async function fetchHppConfigRows() {
  const { data } = await supabase.from("hpp_config").select("*").order("key");
  return data ?? [];
}

export async function fetchBahanOptions() {
  const [{ data: beli }, { data: pinjam }] = await Promise.all([
    supabase
      .from("bahan_pembelian")
      .select("id,nama_bahan,kode_bahan,satuan,harga_satuan,jumlah")
      .order("nama_bahan"),
    supabase
      .from("bahan_pinjam")
      .select("id,nama_bahan,kode_bahan,satuan,harga_satuan,jumlah")
      .order("nama_bahan"),
  ]);
  return [
    ...(beli ?? []).map((r) => ({
      ...r,
      _type: "beli",
      _label: `[Beli] ${r.nama_bahan}${r.kode_bahan ? " (" + r.kode_bahan + ")" : ""}`,
    })),
    ...(pinjam ?? []).map((r) => ({
      ...r,
      _type: "pinjam",
      _label: `[Pinjam] ${r.nama_bahan}${r.kode_bahan ? " (" + r.kode_bahan + ")" : ""}`,
    })),
  ];
}

export async function saveHppTemplates(payloads, { templates, userEmail }) {
  const arr = Array.isArray(payloads) ? payloads : [payloads];
  for (const payload of arr) {
    const record = { ...payload, updated_at: new Date().toISOString(), updated_by: userEmail };
    const existing = templates.find((t) => t.kode_produk === payload.kode_produk);
    if (existing) {
      await supabase.from("hpp_template").update(record).eq("id", existing.id).throwOnError();
    } else {
      await supabase.from("hpp_template").insert(record).throwOnError();
    }
    if (payload.kode_produk && payload.total_hpp > 0) {
      await supabase
        .from("products")
        .update({ hpp: payload.total_hpp })
        .eq("kode", payload.kode_produk);
    }
    logHistory({
      action: "hpp-simpan",
      category: "produksi",
      kode: payload.kode_produk ?? "",
      nama: payload.kode_produk ?? "",
      snapshot: { total_hpp: payload.total_hpp, bahan_items: payload.bahan_items },
      before: existing
        ? { total_hpp: existing.total_hpp, bahan_items: existing.bahan_items }
        : undefined,
    }).catch(() => {});
  }
  return arr.length;
}

export async function deleteHppTemplate(target) {
  await supabase.from("hpp_template").delete().eq("id", target.id);
  logHistory({
    action: "hpp-hapus",
    category: "produksi",
    kode: target.kode_produk ?? "",
    nama: target.kode_produk ?? "",
    snapshot: { total_hpp: target.total_hpp },
  }).catch(() => {});
}

// Dipanggil dari produksi-record/api.js saat batch baru disimpan dengan
// bahan terpilih — supaya Template HPP kode tersebut sudah langsung
// punya bahan yang sama saat admin membukanya nanti. Tidak menimpa
// template yang sudah ada (sudah pernah di-tuning qty-nya).
export async function seedHppTemplateBahan(kodeProduk, bahanList) {
  if (!kodeProduk || !bahanList?.length) return;
  const { data: existing } = await supabase
    .from("hpp_template")
    .select("id")
    .eq("kode_produk", kodeProduk)
    .maybeSingle();
  if (existing) return;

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

  await supabase
    .from("hpp_template")
    .insert({ kode_produk: kodeProduk, bahan_items, total_hpp: 0 })
    .throwOnError();
}

export async function saveHppConfigValue(key, nilai, userEmail) {
  await supabase
    .from("hpp_config")
    .update({ nilai, updated_at: new Date().toISOString(), updated_by: userEmail })
    .eq("key", key);
}
