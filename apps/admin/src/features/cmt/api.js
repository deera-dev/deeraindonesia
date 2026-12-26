import { supabase } from "@deera/shared/lib/supabase";
import { displayName } from "@deera/shared/features/auth/api";
import { logHistory } from "../history/api";
import { groupCardsByKodeSizeWarna, mergeCmtVendors, potonganSudahDiterima } from "./utils";

export function generateKirimNo() {
  const now = new Date();
  const d = now.toISOString().split("T")[0].replace(/-/g, "");
  const rand = Math.floor(Math.random() * 900 + 100);
  return `CMT-${d}-${rand}`;
}

export async function fetchCmtJahitKirim() {
  const { data, error } = await supabase
    .from("cmt_jahit_kirim")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// Kartu yang sudah diterima tim jahit sendiri ikut dikembalikan supaya
// KirimForm bisa menjelaskan kenapa tidak bisa dikirim (pisahPotonganCmt).
export async function fetchAvailablePotonganByKode(kode) {
  if (!kode) return [];
  const { data, error } = await supabase
    .from("jahit_cards")
    .select("id, kode_produk, nama_produk, size, warna, qty, status")
    .eq("kode_produk", kode)
    .is("cmt_jahit_kirim_id", null)
    .neq("status", "done")
    .order("size");
  if (error) throw error;
  return data ?? [];
}

// Upah/pcs bisa diisi belakangan (opsional saat Kirim, lihat KirimForm.jsx)
// -- ini aksi utk mengisi/mengoreksi upah setelah kirim dibuat, berlaku
// utk semua baris kirim_no itu sekaligus (satu kirim = satu kesepakatan
// harga dgn vendor).
export async function updateHargaUpahKirim({ kirimNo, hargaUpah }) {
  const { error } = await supabase
    .from("cmt_jahit_kirim")
    .update({ harga_upah: Number(hargaUpah) || 0, updated_at: new Date().toISOString() })
    .eq("kirim_no", kirimNo);
  if (error) throw error;

  logHistory({
    action: "cmt-jahit-upah",
    category: "produksi",
    kode: kirimNo,
    nama: `Upah/pcs diisi ${Number(hargaUpah) || 0}`,
    snapshot: { kirim_no: kirimNo, harga_upah: Number(hargaUpah) || 0 },
  }).catch(() => {});
}

async function pastikanPotonganBisaDikirim(cardIds) {
  const { data, error } = await supabase
    .from("jahit_cards")
    .select("id, status, cmt_jahit_kirim_id")
    .in("id", cardIds);
  if (error) throw error;
  const rows = data ?? [];
  if (rows.some(potonganSudahDiterima))
    throw new Error(
      "Sebagian potongan sudah diterima tim jahit sendiri, jadi tidak bisa dikirim ke CMT. Tutup form ini lalu pilih kodenya lagi.",
    );
  if (rows.some((r) => r.cmt_jahit_kirim_id) || rows.length < new Set(cardIds).size)
    throw new Error(
      "Sebagian potongan sudah dikirim ke CMT atau sudah tidak ada. Tutup form ini lalu pilih kodenya lagi.",
    );
}

export async function createKirimCmtJahit({
  namaVendor,
  tanggalKirim,
  estimasiSelesai,
  hargaUpah,
  cards,
  catatan,
  user,
}) {
  if (!namaVendor?.trim()) throw new Error("Nama vendor wajib diisi.");
  if (!cards?.length) throw new Error("Tambahkan minimal 1 produk.");

  await pastikanPotonganBisaDikirim(cards.map((c) => c.id));

  const groups = groupCardsByKodeSizeWarna(cards);
  const kirimNo = generateKirimNo();
  const rows = groups.map((g) => ({
    kirim_no: kirimNo,
    nama_vendor: namaVendor.trim(),
    kode_produk: g.kode_produk,
    nama_produk: g.nama_produk ?? null,
    size: g.size,
    warna: g.warna || "_",
    qty: g.qty,
    harga_upah: Number(hargaUpah) || 0,
    status: "dikirim",
    tanggal_kirim: tanggalKirim,
    estimasi_selesai: estimasiSelesai || null,
    catatan: catatan || null,
    created_by: user?.email ?? null,
    created_by_name: displayName(user),
  }));

  const { data, error } = await supabase.from("cmt_jahit_kirim").insert(rows).select();
  if (error) throw error;

  for (let i = 0; i < groups.length; i++) {
    const { error: linkErr } = await supabase
      .from("jahit_cards")
      .update({ cmt_jahit_kirim_id: data[i].id })
      .in("id", groups[i].cardIds);
    if (linkErr) throw linkErr;
  }

  const totalQty = rows.reduce((s, r) => s + r.qty, 0);
  logHistory({
    action: "cmt-jahit-kirim",
    category: "produksi",
    kode: kirimNo,
    nama: `${namaVendor.trim()} · ${totalQty} pcs`,
    snapshot: { kirim_no: kirimNo, nama_vendor: namaVendor.trim(), groups },
  }).catch(() => {});

  return data ?? rows;
}

export async function setorKirimCmtJahit({ kirimNo, tanggalSetor, itemsSetor, catatan }) {
  if (!itemsSetor?.length) throw new Error("Tidak ada baris untuk disetor.");
  const now = new Date().toISOString();
  for (const it of itemsSetor) {
    const payload = {
      status: "setor",
      qty_setor: Number(it.qtySetor) || 0,
      tanggal_setor: tanggalSetor,
      updated_at: now,
    };
    if (catatan) payload.catatan = catatan;
    const { error } = await supabase.from("cmt_jahit_kirim").update(payload).eq("id", it.id);
    if (error) throw error;
  }

  logHistory({
    action: "cmt-jahit-setor",
    category: "produksi",
    kode: kirimNo,
    nama: `Setor ${itemsSetor.length} baris`,
    snapshot: { kirim_no: kirimNo, items: itemsSetor },
  }).catch(() => {});
}

// Koreksi manual qty satu/lebih baris kirim CMT Jahit yg masih "dikirim" --
// admin: "ini bisa di edit dong, terus sync harusnya sama jumlah
// produksi" (qty di kartu disamakan otomatis lewat resyncKirimQtyFromCards
// di bawah, tapi ini jalur manual utk baris lama yg belum pernah disentuh
// fungsi itu, atau koreksi yang memang perlu diisi tangan). Dipakai di
// CmtJahitCard.jsx.
export async function updateQtyKirimCmtJahitRows({ kirimNo, items }) {
  if (!items?.length) return;
  const now = new Date().toISOString();
  for (const it of items) {
    const { error } = await supabase
      .from("cmt_jahit_kirim")
      .update({ qty: Number(it.qty) || 0, updated_at: now })
      .eq("id", it.id);
    if (error) throw error;
  }

  logHistory({
    action: "cmt-jahit-edit-qty",
    category: "produksi",
    kode: kirimNo,
    nama: `Koreksi qty ${items.length} baris`,
    snapshot: { kirim_no: kirimNo, items },
  }).catch(() => {});
}

// Dipanggil dari produksi-jahit/api.js (createJahitCardsForBatch) tiap kali
// admin edit jumlah produksi sebuah batch -- kartu jahit yang qty-nya ikut
// disamakan (masih "belum_assign", lihat catatan di sana) bisa saja sudah
// tertaut ke sebuah kirim CMT (cmt_jahit_kirim_id terisi, qty di baris itu
// SNAPSHOT saat kirim dibuat, BUKAN link hidup). Fungsi ini menjumlahkan
// ulang qty semua kartu yang masih tertaut ke tiap kirim itu & menimpa
// kolom qty-nya, supaya kartu CMT Jahit di halaman Produksi > CMT ikut
// angka produksi terbaru tanpa admin perlu batalkan+kirim ulang. HANYA
// baris berstatus "dikirim" yang disentuh (sudah disetor/selesai/batal
// dianggap final/sudah tercatat sbg dokumen definitif, tidak diutak-atik
// lagi).
export async function resyncKirimQtyFromCards(kirimIds) {
  const uniqueIds = [...new Set(kirimIds ?? [])];
  for (const kirimId of uniqueIds) {
    const { data: kirimRow, error: kirimErr } = await supabase
      .from("cmt_jahit_kirim")
      .select("id, qty, status")
      .eq("id", kirimId)
      .maybeSingle();
    if (kirimErr) throw kirimErr;
    if (!kirimRow || kirimRow.status !== "dikirim") continue;

    const { data: linkedCards, error: cardsErr } = await supabase
      .from("jahit_cards")
      .select("qty")
      .eq("cmt_jahit_kirim_id", kirimId);
    if (cardsErr) throw cardsErr;
    const newQty = (linkedCards ?? []).reduce((s, c) => s + (Number(c.qty) || 0), 0);
    if (newQty === kirimRow.qty) continue;

    const { error } = await supabase
      .from("cmt_jahit_kirim")
      .update({ qty: newQty, updated_at: new Date().toISOString() })
      .eq("id", kirimId);
    if (error) throw error;
  }
}

export async function batalKirimCmtJahit({ kirimNo, ids }) {
  if (!ids?.length) return;
  const { error } = await supabase
    .from("cmt_jahit_kirim")
    .update({ status: "batal", updated_at: new Date().toISOString() })
    .in("id", ids);
  if (error) throw error;

  // Lepas kartu yg tertaut supaya balik tersedia dikirim/dijahit lagi.
  const { error: releaseErr } = await supabase
    .from("jahit_cards")
    .update({ cmt_jahit_kirim_id: null })
    .in("cmt_jahit_kirim_id", ids);
  if (releaseErr) throw releaseErr;

  logHistory({
    action: "cmt-jahit-batal",
    category: "produksi",
    kode: kirimNo,
    nama: "Dibatalkan",
    snapshot: { kirim_no: kirimNo, ids },
  }).catch(() => {});
}

export async function fetchCmtSetoranFull() {
  const { data, error } = await supabase
    .from("cmt_setoran_full")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data ?? [];
}

export async function createSetoranFull({
  namaVendor,
  kodeProduk,
  namaProduk,
  tanggalSetor,
  items,
  hargaUpah,
  catatan,
  user,
}) {
  if (!namaVendor?.trim()) throw new Error("Nama vendor wajib diisi.");
  if (!kodeProduk?.trim()) throw new Error("Kode produk wajib diisi.");
  const cleanItems = (items ?? []).filter((it) => it.size && Number(it.qty) > 0);
  if (!cleanItems.length) throw new Error("Isi minimal 1 baris size/warna dengan qty > 0.");

  const totalQty = cleanItems.reduce((s, it) => s + (Number(it.qty) || 0), 0);
  const totalUpah = totalQty * (Number(hargaUpah) || 0);

  const row = {
    nama_vendor: namaVendor.trim(),
    kode_produk: kodeProduk.trim(),
    nama_produk: namaProduk || null,
    tanggal_setor: tanggalSetor,
    items: cleanItems,
    harga_upah: Number(hargaUpah) || 0,
    total_upah: totalUpah,
    catatan: catatan || null,
    created_by: user?.email ?? null,
    created_by_name: displayName(user),
  };

  const { data, error } = await supabase.from("cmt_setoran_full").insert(row).select().single();
  if (error) throw error;

  for (const it of cleanItems) {
    const warna = it.warna || "_";
    const qty = Number(it.qty) || 0;
    const { error: incErr } = await supabase.rpc("increment_stok_gudang", {
      p_kode: row.kode_produk,
      p_size: it.size,
      p_warna: warna,
      p_delta: qty,
    });
    if (incErr) throw incErr;

    const { error: logErr } = await supabase.from("stok_masuk_log").insert({
      kode: row.kode_produk,
      size: it.size,
      warna,
      qty_kartu: qty,
      stok_sebelum: 0,
      terjual_sebelum: 0,
      qty_ditambahkan: qty,
      cmt_setoran_full_id: data.id,
      created_by: user?.email ?? null,
      created_by_name: displayName(user),
    });
    if (logErr) throw logErr;
  }

  logHistory({
    action: "cmt-full-setor",
    category: "produksi",
    kode: row.kode_produk,
    nama: `${namaVendor.trim()} · ${totalQty} pcs`,
    snapshot: row,
  }).catch(() => {});

  return data;
}

// CMT Full — tahap "Kirim Bahan": bahan mentah ke vendor SEBELUM ada kode
// produk (kode/breakdown baru diisi nanti pas setor, lihat
// createSetoranFull di atas). Jadi di sini cuma catat bahan + jumlah
// yard, TANPA kode produk sama sekali.
export async function fetchCmtFullKirim() {
  const { data, error } = await supabase
    .from("cmt_full_kirim")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data ?? [];
}

export async function createCmtFullKirim({
  namaVendor,
  tanggalKirim,
  estimasiSelesai,
  bahan,
  catatan,
  user,
}) {
  if (!namaVendor?.trim()) throw new Error("Nama vendor wajib diisi.");
  const cleanBahan = (bahan ?? [])
    .filter((b) => b.nama_bahan?.trim() && Number(b.jumlah) > 0)
    .map((b) => ({
      nama_bahan: b.nama_bahan.trim(),
      kode_bahan: b.kode_bahan?.trim() || null,
      satuan: b.satuan || "yard",
      jumlah: Number(b.jumlah) || 0,
    }));
  if (!cleanBahan.length) throw new Error("Isi minimal 1 bahan dengan jumlah > 0.");

  const row = {
    nama_vendor: namaVendor.trim(),
    tanggal_kirim: tanggalKirim,
    estimasi_selesai: estimasiSelesai || null,
    bahan: cleanBahan,
    catatan: catatan || null,
    created_by: user?.email ?? null,
    created_by_name: displayName(user),
  };

  const { data, error } = await supabase.from("cmt_full_kirim").insert(row).select().single();
  if (error) throw error;

  logHistory({
    action: "cmt-full-kirim-bahan",
    category: "produksi",
    kode: namaVendor.trim(),
    nama: `${cleanBahan.length} bahan dikirim`,
    snapshot: row,
  }).catch(() => {});

  return data;
}

export async function deleteCmtFullKirim(id) {
  const { error } = await supabase.from("cmt_full_kirim").delete().eq("id", id);
  if (error) throw error;
}

// Kasbon (uang muka) ke vendor CMT -- TERPISAH dari tabel kasbon karyawan
// (Finance) karena vendor luar tidak punya karyawan_id. Dikurangkan dari
// Perkiraan Total Modal tiap kirim vendor yang sama (lihat
// calcTotalBersihKirim di utils.js), dipotong otomatis saat admin menekan
// "Tandai Dibayar" (lihat tandaiCmtJahitDibayarLangsung di bawah).
export async function fetchCmtKasbon() {
  const { data, error } = await supabase
    .from("cmt_kasbon")
    .select("*")
    .order("tanggal", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createCmtKasbon({ namaVendor, tanggal, jumlah, keterangan, user }) {
  if (!namaVendor?.trim()) throw new Error("Nama vendor wajib diisi.");
  const nominal = Number(jumlah) || 0;
  if (nominal <= 0) throw new Error("Jumlah kasbon harus lebih dari 0.");

  const row = {
    nama_vendor: namaVendor.trim(),
    tanggal: tanggal || new Date().toISOString().split("T")[0],
    jumlah: nominal,
    sisa: nominal,
    keterangan: keterangan || null,
    created_by: user?.email ?? null,
    created_by_name: displayName(user),
  };
  const { data, error } = await supabase.from("cmt_kasbon").insert(row).select().single();
  if (error) throw error;

  logHistory({
    action: "cmt-kasbon-tambah",
    category: "produksi",
    kode: row.nama_vendor,
    nama: `Kasbon ${row.nama_vendor} · Rp ${nominal.toLocaleString("id-ID")}`,
    snapshot: row,
  }).catch(() => {});

  return data;
}

export async function deleteCmtKasbon(id) {
  const { error } = await supabase.from("cmt_kasbon").delete().eq("id", id);
  if (error) throw error;
}

// Status "Sudah Dibayar" via Finance (gaji_cmt) HANYA dianggap lunas kalau
// periode gajian_minggu-nya sudah difinalisasi -- sekadar masuk draft
// gajian minggu ini belum cukup (lihat isKirimDibayar di utils.js).
export async function fetchGajiCmtFinalizedIds() {
  const { data, error } = await supabase.from("gaji_cmt").select("id, gajian_minggu(status)");
  if (error) throw error;
  return (data ?? []).filter((r) => r.gajian_minggu?.status === "final").map((r) => r.id);
}

// "Tandai Dibayar" langsung dari Admin, TANPA lewat gaji_cmt/Finance --
// utk vendor yang dibayar cash di tempat, di luar siklus gajian mingguan
// (lihat diskusi fitur). Kasbon vendor yang masih 'belum' lunas dipotong
// FIFO (tanggal kasbon paling lama duluan) dari totalModal kirim ini,
// maksimal sebesar totalModal itu sendiri -- sisa kasbon yang lebih besar
// dari totalModal TETAP tersisa (potongan lanjut di kirim berikutnya).
export async function tandaiCmtJahitDibayarLangsung({
  kirimNo,
  namaVendor,
  ids,
  totalModal,
  user,
}) {
  if (!ids?.length) throw new Error("Tidak ada baris untuk ditandai dibayar.");

  const { data: kasbonRows, error: kasbonErr } = await supabase
    .from("cmt_kasbon")
    .select("*")
    .eq("nama_vendor", namaVendor)
    .eq("status", "belum")
    .order("tanggal", { ascending: true });
  if (kasbonErr) throw kasbonErr;

  let sisaButuh = Number(totalModal) || 0;
  let kasbonDipakai = 0;
  const now = new Date().toISOString();
  for (const k of kasbonRows ?? []) {
    if (sisaButuh <= 0) break;
    const ambil = Math.min(k.sisa, sisaButuh);
    if (ambil <= 0) continue;
    sisaButuh -= ambil;
    kasbonDipakai += ambil;
    const sisaBaru = k.sisa - ambil;
    const { error: updKasbonErr } = await supabase
      .from("cmt_kasbon")
      .update({
        sisa: sisaBaru,
        status: sisaBaru === 0 ? "lunas" : "belum",
        riwayat_potongan: [
          ...(k.riwayat_potongan ?? []),
          { tanggal: now, jumlah: ambil, kirim_no: kirimNo },
        ],
        updated_at: now,
      })
      .eq("id", k.id);
    if (updKasbonErr) throw updKasbonErr;
  }

  const totalBersih = (Number(totalModal) || 0) - kasbonDipakai;

  const { error } = await supabase
    .from("cmt_jahit_kirim")
    .update({
      dibayar_langsung: true,
      dibayar_langsung_at: now,
      dibayar_langsung_jumlah: totalBersih,
      dibayar_langsung_by: user?.email ?? null,
      dibayar_langsung_by_name: displayName(user),
      updated_at: now,
    })
    .in("id", ids);
  if (error) throw error;

  logHistory({
    action: "cmt-jahit-dibayar-langsung",
    category: "produksi",
    kode: kirimNo,
    nama: `${namaVendor} · dibayar Rp ${totalBersih.toLocaleString("id-ID")}${
      kasbonDipakai > 0 ? ` (kasbon dipotong Rp ${kasbonDipakai.toLocaleString("id-ID")})` : ""
    }`,
    snapshot: { kirim_no: kirimNo, totalModal, kasbonDipakai, totalBersih },
  }).catch(() => {});

  return { kasbonDipakai, totalBersih };
}

export async function fetchCmtVendors() {
  const [saved, ...sources] = await Promise.all([
    supabase.from("cmt_vendor").select("nama, lokasi"),
    supabase.from("cmt_jahit_kirim").select("nama_vendor, harga_upah, created_at"),
    supabase.from("cmt_setoran_full").select("nama_vendor, harga_upah, created_at"),
    supabase.from("cmt_full_kirim").select("nama_vendor"),
    supabase.from("cmt_kasbon").select("nama_vendor"),
  ]);
  for (const res of sources) if (res.error) throw res.error;
  const rows = sources.flatMap((res) => res.data ?? []);
  return mergeCmtVendors(
    saved.error ? [] : (saved.data ?? []),
    rows.map((r) => r.nama_vendor),
    rows,
  );
}

export async function saveCmtVendor({ nama, lokasi }) {
  const namaBersih = nama?.trim();
  if (!namaBersih) return;
  const now = new Date().toISOString();
  const { error } =
    lokasi === undefined
      ? await supabase
          .from("cmt_vendor")
          .upsert({ nama: namaBersih }, { onConflict: "nama", ignoreDuplicates: true })
      : await supabase
          .from("cmt_vendor")
          .upsert(
            { nama: namaBersih, lokasi: lokasi?.trim() || null, updated_at: now },
            { onConflict: "nama" },
          );
  if (error) throw error;
}

export async function updateKirimCmtJahit({
  kirimNo,
  namaVendor,
  tanggalKirim,
  estimasiSelesai,
  catatan,
}) {
  if (!kirimNo) throw new Error("No kirim tidak ada.");
  if (!namaVendor?.trim()) throw new Error("Nama vendor wajib diisi.");
  if (!tanggalKirim) throw new Error("Tanggal kirim wajib diisi.");
  const patch = {
    nama_vendor: namaVendor.trim(),
    tanggal_kirim: tanggalKirim,
    estimasi_selesai: estimasiSelesai || null,
    catatan: catatan?.trim() || null,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("cmt_jahit_kirim").update(patch).eq("kirim_no", kirimNo);
  if (error) throw error;

  logHistory({
    action: "cmt-jahit-edit",
    category: "produksi",
    kode: kirimNo,
    nama: `Edit kiriman · ${patch.nama_vendor}`,
    snapshot: { kirim_no: kirimNo, ...patch },
  }).catch(() => {});
}
