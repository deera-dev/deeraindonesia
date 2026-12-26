import { fetchAllRows } from "@deera/shared/lib/fetchAllRows";
import { supabase } from "@deera/shared/lib/supabase";
import { uploadMedia } from "@deera/shared/lib/mediaUpload";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { logHistory } from "../history/api";

export async function fetchStokMap() {
  const { data, error } = await supabase.rpc("get_stock_summary");
  if (error || !data) return {};
  return data;
}

export async function fetchSoldQtyMap() {
  const { data, error } = await supabase.rpc("get_product_sold_qty");
  if (error || !data) return {};
  return data;
}

// {kode: ["cideng","tegalgubug"]} -- HANYA kode yg punya lokasi belum
// pernah dikunjungi; lihat catatan histori di migrasi RPC-nya.
export async function fetchKodeBelumKePasar() {
  const { data, error } = await supabase.rpc("get_kode_belum_ke_pasar");
  if (error || !data) return {};
  return data;
}

export async function fetchProductBadges(days = 30) {
  const { data, error } = await supabase.rpc("refresh_product_badges", { p_days: days });
  if (error || !data) return {};
  return data;
}

const KOLASE_ROLES = ["kolase_pilihan", "kolase_warna"];

export async function fetchKolaseByKode() {
  const [setsRes, gensRes] = await Promise.all([
    supabase.from("ai_generation_sets").select("id, product_kode"),
    supabase
      .from("ai_generations")
      .select("generation_set_id, image_role, output_image_url, output_thumb_url, created_at")
      .in("image_role", KOLASE_ROLES)
      .eq("status", "completed")
      .order("created_at", { ascending: false }),
  ]);
  if (setsRes.error) throw setsRes.error;
  if (gensRes.error) throw gensRes.error;

  const setToKode = new Map((setsRes.data ?? []).map((s) => [s.id, s.product_kode]));
  const byKode = {};
  for (const role of KOLASE_ROLES) {
    for (const g of gensRes.data ?? []) {
      if (g.image_role !== role) continue;
      const kode = setToKode.get(g.generation_set_id);
      const image = g.output_image_url || g.output_thumb_url;
      if (!kode || !image || byKode[kode]) continue;
      byKode[kode] = { image, thumb: g.output_thumb_url || g.output_image_url };
    }
  }
  return byKode;
}

export async function fetchProductPriceHistory(kode) {
  const { data, error } = await supabase.rpc("get_product_price_history", { p_kode: kode });
  if (error || !data) return [];
  return data;
}

export async function fetchProductAchievements(kode) {
  const { data, error } = await supabase.rpc("get_product_achievements", { p_kode: kode });
  if (error || !data) return [];
  return data;
}

export async function fetchProductBadgeReason(kode) {
  const { data, error } = await supabase.rpc("get_product_badge_reason", {
    p_kode: kode,
    p_days: 30,
  });
  if (error || !data || data.length === 0) return null;
  return data[0];
}

export async function fetchProductBadgeHistory(kode) {
  const { data, error } = await supabase.rpc("get_product_badge_history", { p_kode: kode });
  if (error || !data) return [];
  return data;
}

export async function fetchStokWarnaByKode(kode) {
  const { data } = await supabase
    .from("stok_warna")
    .select("size, warna, gudang, cideng, tegalgubug, ngorder")
    .eq("kode", kode);
  const map = {};
  (data ?? []).forEach((row) => {
    if (!map[row.size]) map[row.size] = {};
    map[row.size][row.warna] = {
      gudang: row.gudang,
      cideng: row.cideng,
      tegalgubug: row.tegalgubug,
      ngorder: row.ngorder,
    };
  });
  return map;
}

// RPC mengembalikan per UKURAN -- { [size]: { gudang, cideng, tegalgubug, total } }
// -- 1 kode bisa punya >1 ukuran (mis. Midi + Gamis) dgn stok/produksi yang
// independen, jadi sengaja TIDAK dijumlah jadi 1 angka di sini.
export async function fetchSalesByKode(kode) {
  const { data, error } = await supabase.rpc("get_sales_summary_by_product", {
    p_kode: kode,
  });

  if (error) {
    console.error("[fetchSalesByKode] error:", error);
    return {};
  }

  return data ?? {};
}

export async function fetchReturRows(kode) {
  const PAGE = 1000;
  const out = [];
  for (let from = 0; ; from += PAGE) {
    let q = supabase.from("sales").select("id, items").eq("type", "retur");
    if (kode) q = q.contains("items", [{ kode }]);
    const { data, error } = await q.order("id").range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

export async function fetchDikirimByKode(kode) {
  const { data, error } = await supabase.rpc("get_keep_terkirim_summary_by_product", {
    p_kode: kode,
  });

  if (error) {
    console.error("[fetchDikirimByKode] error:", error);
    return {};
  }

  return data ?? {};
}

export async function fetchSalesDetailByKode(kode) {
  const { data, error } = await supabase.rpc("get_sales_detail_by_product", {
    p_kode: kode,
  });

  if (error || !data) {
    console.error("[fetchSalesDetailByKode] error:", error);
    return [];
  }

  return data.map((row) => ({
    id: row.id,
    created_at: row.created_at,
    buyer_name: row.buyer_name,
    buyer_hp: row.buyer_hp,
    location: row.location,
    qty: row.qty,
  }));
}

export async function fetchProducedByKode(kode) {
  const { data, error } = await supabase
    .from("produksi_batch")
    .select("sizes")
    .eq("kode_produk", kode);

  if (error || !data) return {};

  const map = {};
  data.forEach((batch) => {
    (batch.sizes ?? []).forEach(({ size, warna }) => {
      if (!size) return;
      const qtyForSize = (warna ?? []).reduce((s, w) => s + (Number(w.qty) || 0), 0);
      map[size] = (map[size] ?? 0) + qtyForSize;
    });
  });
  return map;
}

export async function saveProduct({
  isEdit,
  originalKode,
  finalKode,
  fields,
  mainImage,
  seriWarnaImage,
  videoFile,
  detailImages,
  warna,
  warnaRenames = [],
  activeSet,
  hargaMap,
  stokWarnaMap,
  productBefore,
}) {
  const mainUrl = mainImage
    ? mainImage.type === "url"
      ? mainImage.url
      : (await uploadMedia(mainImage.file, { kind: "image" })).url
    : null;
  const seriWarnaUrl = seriWarnaImage
    ? seriWarnaImage.type === "url"
      ? seriWarnaImage.url
      : (await uploadMedia(seriWarnaImage.file, { kind: "image" })).url
    : null;
  const videoUrl = videoFile
    ? videoFile.type === "url"
      ? videoFile.url
      : (await uploadMedia(videoFile.file, { kind: "video" })).url
    : null;
  const detailUrls = await Promise.all(
    detailImages.map((img) =>
      img.type === "url" ? img.url : uploadMedia(img.file, { kind: "image" }).then((r) => r.url),
    ),
  );

  const variants = SIZE_PRESETS.filter((p) => activeSet.has(p.size)).map((p) => ({
    size: p.size,
    ld: p.ld,
    pb: p.pb,
    harga: parseInt(hargaMap[p.size] ?? "0") || 0,
  }));

  const payload = {
    kode: finalKode,
    nama: fields.nama.trim(),
    image: mainUrl,
    seri_warna: seriWarnaUrl,
    video: videoUrl,
    detail: detailUrls,
    bahan: fields.bahan.trim(),
    variants,
    hpp: parseInt(fields.hpp.replace(/\D/g, "")) || 0,
    warna,
  };

  if (isEdit) {
    const { error } = await supabase.from("products").update(payload).eq("kode", originalKode);
    if (error) throw error;
    await logHistory({
      action: "edit",
      category: "produk",
      kode: finalKode,
      nama: payload.nama,
      snapshot: payload,
      before: productBefore,
    });
  } else {
    const { error } = await supabase.from("products").insert(payload);
    if (error) throw error;
    await logHistory({
      action: "tambah",
      category: "produk",
      kode: finalKode,
      nama: payload.nama,
      snapshot: payload,
    });
  }

  if (isEdit && warnaRenames.length > 0) {
    for (const { from, to } of warnaRenames) {
      const { error: renameErr } = await supabase.rpc("rename_produk_warna", {
        p_kode: originalKode,
        p_old_warna: from,
        p_new_warna: to,
      });
      if (renameErr) throw renameErr;
    }
  }

  const warnaList = warna.length > 0 ? warna : ["_"];
  const existingKeys = new Set();
  for (const [size, warnaMap] of Object.entries(stokWarnaMap)) {
    for (const w of Object.keys(warnaMap)) existingKeys.add(`${size}__${w}`);
  }
  for (const { from, to } of warnaRenames) {
    for (const key of [...existingKeys]) {
      const suffix = `__${from}`;
      if (key.endsWith(suffix)) {
        const size = key.slice(0, -suffix.length);
        existingKeys.add(`${size}__${to}`);
      }
    }
  }
  const newRows = SIZE_PRESETS.filter((p) => activeSet.has(p.size))
    .flatMap((p) => warnaList.map((w) => ({ size: p.size, warna: w })))
    .filter((c) => !existingKeys.has(`${c.size}__${c.warna}`))
    .map((c) => ({
      kode: finalKode,
      size: c.size,
      warna: c.warna,
      gudang: 0,
      cideng: 0,
      tegalgubug: 0,
      ngorder: 0,
      updated_at: new Date().toISOString(),
    }));
  if (newRows.length > 0) {
    const { error: stokErr } = await supabase.from("stok_warna").insert(newRows);
    if (stokErr) throw stokErr;
  }

  if (isEdit) {
    const currentSet = new Set(warnaList);
    const orphanedWarnas = new Set();
    for (const warnaMap of Object.values(stokWarnaMap)) {
      for (const w of Object.keys(warnaMap)) if (!currentSet.has(w)) orphanedWarnas.add(w);
    }
    for (const orphanW of orphanedWarnas) {
      let del = supabase.from("stok_warna").delete().eq("kode", finalKode).eq("warna", orphanW);
      if (orphanW === "_")
        del = del.eq("gudang", 0).eq("cideng", 0).eq("tegalgubug", 0).eq("ngorder", 0);
      await del;
      // BUG FIX (November 2026, laporan admin "seharusnya" per lokasi
      // kelihatan lebih besar dari jumlah warna yang tampil di layar) —
      // warna yang dihapus dari produk tapi baris expected_stok-nya
      // (termasuk baseline_* dari migrasi anchor SO) tidak ikut
      // dibersihkan jadi "hantu" yang tetap kehitung di seharusnya per
      // lokasi walau warnanya sendiri sudah tidak ada lagi di produk.
      await supabase.from("expected_stok").delete().eq("kode", finalKode).eq("warna", orphanW);
    }

    // BUG FIX (November 2026, laporan admin: POS masih nampilin ukuran yang
    // sudah dihapus dari produk, mis. "Midi Jumbo" padahal cuma "Midi" yang
    // aktif/ada harganya) — sama seperti warna di atas, ukuran yang
    // dihapus dari activeSet tapi baris stok_warna/expected_stok-nya tidak
    // ikut dibersihkan jadi "hantu": apps/pos/.../ProductList.jsx menyusun
    // daftar ukuran dari union(variants, stokByWarna), jadi ukuran orphan
    // ini tetap ikut muncul (harga 0, tombol disabled) walau sudah tidak
    // ada lagi di Edit Produk.
    const orphanedSizes = Object.keys(stokWarnaMap).filter((s) => !activeSet.has(s));
    for (const orphanS of orphanedSizes) {
      await supabase.from("stok_warna").delete().eq("kode", finalKode).eq("size", orphanS);
      await supabase.from("expected_stok").delete().eq("kode", finalKode).eq("size", orphanS);
    }
  }

  return payload;
}

// Admin: "fitur sold out atau barang udah ga ready lagi dan udah ga bakal
// ada lagi ... kalau button ini diklik, produk tersebut dihilangkan aja
// dari list produk active, tapi nanti bisa tetap dilihat" — beda dari
// "HABIS" (badge otomatis dari stok=0, bisa direstock lagi), ini status
// manual permanen. Produk tetap ADA (tidak dihapus), cuma disembunyikan
// dari grid utama Admin & picker POS by default (lihat filterAndSortProducts
// & apps/pos/src/hooks/useProducts.js) — Catalog TIDAK difilter (sengaja).
export async function toggleProductDiscontinued(kode, discontinued, productMeta) {
  const { error } = await supabase
    .from("products")
    .update({ discontinued, discontinued_at: discontinued ? new Date().toISOString() : null })
    .eq("kode", kode);
  if (error) throw error;
  await logHistory({
    action: discontinued ? "nonaktifkan" : "aktifkan",
    category: "produk",
    kode,
    nama: productMeta?.nama ?? kode,
    snapshot: { discontinued },
  });
}

export async function deleteProductCascade(kode) {
  await supabase.from("produksi_batch").delete().eq("kode_produk", kode);
  await supabase.from("expected_stok").delete().eq("kode", kode);
  await supabase.from("hpp_template").delete().eq("kode_produk", kode);
  await supabase.from("stok_warna").delete().eq("kode", kode);
  const { data: produk } = await supabase
    .from("products")
    .select("kode, nama")
    .eq("kode", kode)
    .single();
  await supabase.from("products").delete().eq("kode", kode);
  await logHistory({
    action: "hapus",
    category: "produk",
    kode,
    nama: produk?.nama ?? kode,
    snapshot: null,
  });
}

// Baris stok_warna mentah per kode+size TERMASUK updated_at -- dipakai
// khusus utk Koreksi Stok (lihat planKoreksiStok di utils.js), beda dari
// fetchStokWarnaByKode di atas yang sudah diringkas tanpa updated_at utk
// tampilan "Stok per Warna" biasa.
export async function fetchStokWarnaRows(kode, size) {
  const { data, error } = await supabase
    .from("stok_warna")
    .select("warna, gudang, cideng, tegalgubug, ngorder, updated_at")
    .eq("kode", kode)
    .eq("size", size);
  if (error) throw error;
  return data ?? [];
}

export async function fetchPolaBukuPotongan(kode) {
  const expected = fetchAllRows((from, to) => {
    let q = supabase.from("expected_stok").select("kode, size, warna, expected_qty");
    if (kode) q = q.eq("kode", kode);
    return q.order("id").range(from, to);
  });
  const [expRes, soldRes, dikirimRes] = await Promise.all([
    expected,
    supabase.rpc("get_sold_summary_by_variant"),
    supabase.rpc("get_keep_terkirim_summary_by_variant"),
  ]);
  if (expRes.error) throw expRes.error;
  if (soldRes.error) throw soldRes.error;
  if (dikirimRes.error) throw dikirimRes.error;
  return {
    expectedRows: expRes.data ?? [],
    soldMap: soldRes.data ?? {},
    dikirimMap: dikirimRes.data ?? {},
  };
}

// Terapkan hasil planKoreksiStok ke stok_warna -- koreksi "Stok
// seharusnya" di ProductDetailModal (admin: Produksi/Terjual/Dikirim
// pasti, Stok dari Stok Opname tidak pasti, jadi stok yang dianggap
// salah dikurangi langsung ke angka yang seharusnya).
export async function applyKoreksiStok({ kode, size, rows, changes, productMeta, sumber }) {
  if (!changes?.length) return;
  const now = new Date().toISOString();
  const toByWarna = {};
  for (const c of changes) {
    (toByWarna[c.warna] ??= {})[c.location] = c.to;
  }
  const upsertRows = Object.entries(toByWarna).map(([warna, overrides]) => {
    const row = (rows ?? []).find((r) => r.warna === warna) ?? {};
    return {
      kode,
      size,
      warna,
      gudang: overrides.gudang ?? row.gudang ?? 0,
      cideng: overrides.cideng ?? row.cideng ?? 0,
      tegalgubug: overrides.tegalgubug ?? row.tegalgubug ?? 0,
      ngorder: overrides.ngorder ?? row.ngorder ?? 0,
      updated_at: now,
    };
  });
  const { error } = await supabase.from("stok_warna").upsert(upsertRows, { onConflict: "kode,size,warna" });
  if (error) throw error;

  await logHistory({
    action: "koreksi-stok",
    category: "stok",
    kode,
    nama: productMeta?.nama ?? kode,
    snapshot: {
      size,
      changes: changes.map(({ warna, location, to }) => ({ warna, location, to })),
      ...(sumber ? { sumber } : {}),
    },
    before: { size, changes: changes.map(({ warna, location, from }) => ({ warna, location, from })) },
  });
}
