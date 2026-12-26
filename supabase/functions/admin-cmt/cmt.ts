import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { getActor } from "../_shared/actor.ts";
import { logHistory } from "../_shared/history.ts";
import { asRaw, date, optionalDate, text } from "../_shared/input.ts";

type Row = Record<string, unknown>;

function check(error: unknown) {
  if (error) throw error;
}

async function rpc(db: SupabaseClient, name: string, args: Row) {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

function ids(value: unknown) {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
}

const rupiah = (n: number) => n.toLocaleString("id-ID");

async function newestFirst(db: SupabaseClient, table: string, limit?: number) {
  let q = db.from(table).select("*").order("created_at", { ascending: false });
  if (limit) q = q.limit(limit);
  const { data, error } = await q;
  check(error);
  return data ?? [];
}

export const jahitKirim = (db: SupabaseClient) => newestFirst(db, "cmt_jahit_kirim");
export const setoranFull = (db: SupabaseClient) => newestFirst(db, "cmt_setoran_full", 100);
export const fullKirim = (db: SupabaseClient) => newestFirst(db, "cmt_full_kirim", 100);

export async function availablePotongan(db: SupabaseClient, raw: unknown) {
  const kode = asRaw(raw).kode;
  if (typeof kode !== "string" || !kode) return [];
  const { data, error } = await db
    .from("jahit_cards")
    .select("id, kode_produk, nama_produk, size, warna, qty, status")
    .eq("kode_produk", kode)
    .is("cmt_jahit_kirim_id", null)
    .neq("status", "done")
    .order("size");
  check(error);
  return data ?? [];
}

export async function updateHargaUpah(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const kirimNo = text(r.kirimNo, "No kirim tidak ada.");
  const harga = Number(r.hargaUpah) || 0;
  const { error } = await db
    .from("cmt_jahit_kirim")
    .update({ harga_upah: harga, updated_at: new Date().toISOString() })
    .eq("kirim_no", kirimNo);
  check(error);
  await logHistory(db, {
    action: "cmt-jahit-upah",
    category: "produksi",
    kode: kirimNo,
    nama: `Upah/pcs diisi ${harga}`,
    snapshot: { kirim_no: kirimNo, harga_upah: harga },
  });
  return { ok: true };
}

export async function createKirim(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const groups = Array.isArray(r.groups) ? r.groups : [];
  if (groups.length === 0) throw new Error("Tambahkan minimal 1 produk.");
  const kirimNo = text(r.kirimNo, "No kirim tidak ada.");
  const args = {
    p_kirim_no: kirimNo,
    p_nama_vendor: text(r.namaVendor, "Nama vendor wajib diisi."),
    p_tanggal_kirim: date(r.tanggalKirim),
    p_estimasi_selesai: optionalDate(r.estimasiSelesai),
    p_harga_upah: Number(r.hargaUpah) || 0,
    p_catatan: r.catatan || null,
    p_groups: groups,
  };
  await assertCardsBisaDikirim(db, groups);
  await rpc(db, "create_kirim_cmt_jahit", args);
  return { kirim_no: kirimNo };
}

async function assertCardsBisaDikirim(db: SupabaseClient, groups: unknown[]) {
  const cardIds = [...new Set(groups.flatMap((g) => ids(asRaw(g).cardIds)))];
  if (cardIds.length === 0) return;
  const { data, error } = await db
    .from("jahit_cards")
    .select("id, status, cmt_jahit_kirim_id")
    .in("id", cardIds);
  check(error);
  const blocked = ((data ?? []) as Row[]).some(
    (c) => c.status !== "belum_assign" || c.cmt_jahit_kirim_id != null,
  );
  if (blocked) {
    throw new Error(
      "Sebagian potongan sudah diterima tim jahit sendiri atau sudah dikirim, jadi tidak bisa dikirim ke CMT. Tutup lalu buka lagi form Kirim.",
    );
  }
}

export async function setorKirim(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const items = Array.isArray(r.itemsSetor) ? r.itemsSetor : [];
  if (items.length === 0) throw new Error("Tidak ada baris untuk disetor.");
  await rpc(db, "setor_kirim_cmt_jahit", {
    p_kirim_no: text(r.kirimNo, "No kirim tidak ada."),
    p_tanggal_setor: date(r.tanggalSetor),
    p_items: items,
    p_catatan: r.catatan || null,
  });
  return { ok: true };
}

export async function updateQtyRows(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const items = (Array.isArray(r.items) ? r.items : []).map(asRaw);
  if (items.length === 0) return { ok: true };
  const kirimNo = text(r.kirimNo, "No kirim tidak ada.");
  const now = new Date().toISOString();
  for (const it of items) {
    const { error } = await db
      .from("cmt_jahit_kirim")
      .update({ qty: Number(it.qty) || 0, updated_at: now })
      .eq("id", text(it.id, "Baris kiriman tidak ditemukan."));
    check(error);
  }
  await logHistory(db, {
    action: "cmt-jahit-edit-qty",
    category: "produksi",
    kode: kirimNo,
    nama: `Koreksi qty ${items.length} baris`,
    snapshot: { kirim_no: kirimNo, items },
  });
  return { ok: true };
}

export async function resyncKirimQty(db: SupabaseClient, raw: unknown) {
  for (const kirimId of new Set(ids(asRaw(raw).kirimIds))) {
    const { data: kirim, error: kirimErr } = await db
      .from("cmt_jahit_kirim")
      .select("id, qty, status")
      .eq("id", kirimId)
      .maybeSingle();
    check(kirimErr);
    const row = kirim as Row | null;
    if (!row || row.status !== "dikirim") continue;
    const { data: cards, error: cardsErr } = await db
      .from("jahit_cards")
      .select("qty")
      .eq("cmt_jahit_kirim_id", kirimId);
    check(cardsErr);
    const qty = ((cards ?? []) as Row[]).reduce((s, c) => s + (Number(c.qty) || 0), 0);
    if (qty === row.qty) continue;
    const { error } = await db
      .from("cmt_jahit_kirim")
      .update({ qty, updated_at: new Date().toISOString() })
      .eq("id", kirimId);
    check(error);
  }
  return { ok: true };
}

export async function batalKirim(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const list = ids(r.ids);
  if (list.length === 0) return { ok: true };
  await rpc(db, "batal_kirim_cmt_jahit", {
    p_kirim_no: text(r.kirimNo, "No kirim tidak ada."),
    p_ids: list,
  });
  return { ok: true };
}

export async function createSetoranFull(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const items = (Array.isArray(r.items) ? r.items : [])
    .map(asRaw)
    .filter((it) => it.size && Number(it.qty) > 0);
  if (items.length === 0) throw new Error("Isi minimal 1 baris size/warna dengan qty > 0.");
  return rpc(db, "create_setoran_full", {
    p_nama_vendor: text(r.namaVendor, "Nama vendor wajib diisi."),
    p_kode_produk: text(r.kodeProduk, "Kode produk wajib diisi."),
    p_nama_produk: r.namaProduk || null,
    p_tanggal_setor: date(r.tanggalSetor),
    p_items: items,
    p_harga_upah: Number(r.hargaUpah) || 0,
    p_catatan: r.catatan || null,
  });
}

export async function createFullKirim(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const bahan = (Array.isArray(r.bahan) ? r.bahan : [])
    .map(asRaw)
    .filter((b) => typeof b.nama_bahan === "string" && b.nama_bahan.trim() && Number(b.jumlah) > 0)
    .map((b) => ({
      nama_bahan: String(b.nama_bahan).trim(),
      kode_bahan:
        typeof b.kode_bahan === "string" && b.kode_bahan.trim() ? b.kode_bahan.trim() : null,
      satuan: b.satuan || "yard",
      jumlah: Number(b.jumlah) || 0,
    }));
  if (bahan.length === 0) throw new Error("Isi minimal 1 bahan dengan jumlah > 0.");
  return rpc(db, "create_cmt_full_kirim", {
    p_nama_vendor: text(r.namaVendor, "Nama vendor wajib diisi."),
    p_tanggal_kirim: date(r.tanggalKirim),
    p_estimasi_selesai: optionalDate(r.estimasiSelesai),
    p_bahan: bahan,
    p_catatan: r.catatan || null,
  });
}

async function deleteById(db: SupabaseClient, table: string, raw: unknown) {
  const { error } = await db
    .from(table)
    .delete()
    .eq("id", text(asRaw(raw).id, "Data tidak ditemukan."));
  check(error);
  return { ok: true };
}

export const deleteFullKirim = (db: SupabaseClient, raw: unknown) =>
  deleteById(db, "cmt_full_kirim", raw);
export const deleteKasbon = (db: SupabaseClient, raw: unknown) => deleteById(db, "cmt_kasbon", raw);

export async function kasbon(db: SupabaseClient) {
  const { data, error } = await db
    .from("cmt_kasbon")
    .select("*")
    .order("tanggal", { ascending: true });
  check(error);
  return data ?? [];
}

export async function createKasbon(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const nominal = Number(r.jumlah) || 0;
  if (nominal <= 0) throw new Error("Jumlah kasbon harus lebih dari 0.");
  const actor = await getActor(db);
  const row = {
    nama_vendor: text(r.namaVendor, "Nama vendor wajib diisi."),
    tanggal: optionalDate(r.tanggal) ?? new Date().toISOString().split("T")[0],
    jumlah: nominal,
    sisa: nominal,
    keterangan: r.keterangan || null,
    created_by: actor.email,
    created_by_name: actor.name,
  };
  const { data, error } = await db.from("cmt_kasbon").insert(row).select().single();
  check(error);
  await logHistory(db, {
    action: "cmt-kasbon-tambah",
    category: "produksi",
    kode: row.nama_vendor,
    nama: `Kasbon ${row.nama_vendor} · Rp ${rupiah(nominal)}`,
    snapshot: row,
  });
  return data;
}

export async function gajiFinalizedIds(db: SupabaseClient) {
  const { data, error } = await db.from("gaji_cmt").select("id, gajian_minggu(status)");
  check(error);
  return ((data ?? []) as Row[])
    .filter((r) => asRaw(r.gajian_minggu).status === "final")
    .map((r) => r.id);
}

export async function dibayarLangsung(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const list = ids(r.ids);
  if (list.length === 0) throw new Error("Tidak ada baris untuk ditandai dibayar.");
  const kirimNo = text(r.kirimNo, "No kirim tidak ada.");
  const namaVendor = text(r.namaVendor, "Nama vendor wajib diisi.");
  const totalModal = Number(r.totalModal) || 0;

  const { data: kasbonRows, error: kasbonErr } = await db
    .from("cmt_kasbon")
    .select("*")
    .eq("nama_vendor", namaVendor)
    .eq("status", "belum")
    .order("tanggal", { ascending: true });
  check(kasbonErr);

  let sisaButuh = totalModal;
  let kasbonDipakai = 0;
  const now = new Date().toISOString();
  for (const k of (kasbonRows ?? []) as Row[]) {
    if (sisaButuh <= 0) break;
    const sisa = Number(k.sisa) || 0;
    const ambil = Math.min(sisa, sisaButuh);
    if (ambil <= 0) continue;
    sisaButuh -= ambil;
    kasbonDipakai += ambil;
    const sisaBaru = sisa - ambil;
    const riwayat = Array.isArray(k.riwayat_potongan) ? k.riwayat_potongan : [];
    const { error } = await db
      .from("cmt_kasbon")
      .update({
        sisa: sisaBaru,
        status: sisaBaru === 0 ? "lunas" : "belum",
        riwayat_potongan: [...riwayat, { tanggal: now, jumlah: ambil, kirim_no: kirimNo }],
        updated_at: now,
      })
      .eq("id", k.id);
    check(error);
  }

  const totalBersih = totalModal - kasbonDipakai;
  const actor = await getActor(db);
  const { error } = await db
    .from("cmt_jahit_kirim")
    .update({
      dibayar_langsung: true,
      dibayar_langsung_at: now,
      dibayar_langsung_jumlah: totalBersih,
      dibayar_langsung_by: actor.email,
      dibayar_langsung_by_name: actor.name,
      updated_at: now,
    })
    .in("id", list);
  check(error);

  await logHistory(db, {
    action: "cmt-jahit-dibayar-langsung",
    category: "produksi",
    kode: kirimNo,
    nama: `${namaVendor} · dibayar Rp ${rupiah(totalBersih)}${
      kasbonDipakai > 0 ? ` (kasbon dipotong Rp ${rupiah(kasbonDipakai)})` : ""
    }`,
    snapshot: { kirim_no: kirimNo, totalModal: r.totalModal, kasbonDipakai, totalBersih },
  });
  return { kasbonDipakai, totalBersih };
}

export async function vendorSources(db: SupabaseClient) {
  const [saved, ...sources] = await Promise.all([
    db.from("cmt_vendor").select("nama, lokasi"),
    db.from("cmt_jahit_kirim").select("nama_vendor, harga_upah, created_at"),
    db.from("cmt_setoran_full").select("nama_vendor, harga_upah, created_at"),
    db.from("cmt_full_kirim").select("nama_vendor"),
    db.from("cmt_kasbon").select("nama_vendor"),
  ]);
  for (const res of sources) check(res.error);
  return {
    saved: saved.error ? [] : (saved.data ?? []),
    rows: sources.flatMap((res) => res.data ?? []),
  };
}

export async function saveVendor(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const nama = typeof r.nama === "string" ? r.nama.trim() : "";
  if (!nama) return { ok: true };
  const { error } =
    r.lokasi === undefined
      ? await db.from("cmt_vendor").upsert({ nama }, { onConflict: "nama", ignoreDuplicates: true })
      : await db.from("cmt_vendor").upsert(
          {
            nama,
            lokasi: typeof r.lokasi === "string" && r.lokasi.trim() ? r.lokasi.trim() : null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "nama" },
        );
  check(error);
  return { ok: true };
}

export async function updateKirim(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const kirimNo = text(r.kirimNo, "No kirim tidak ada.");
  const patch = {
    nama_vendor: text(r.namaVendor, "Nama vendor wajib diisi."),
    tanggal_kirim: date(r.tanggalKirim),
    estimasi_selesai: optionalDate(r.estimasiSelesai),
    catatan: typeof r.catatan === "string" && r.catatan.trim() ? r.catatan.trim() : null,
    updated_at: new Date().toISOString(),
  };
  const { error } = await db.from("cmt_jahit_kirim").update(patch).eq("kirim_no", kirimNo);
  check(error);
  await logHistory(db, {
    action: "cmt-jahit-edit",
    category: "produksi",
    kode: kirimNo,
    nama: `Edit kiriman · ${patch.nama_vendor}`,
    snapshot: { kirim_no: kirimNo, ...patch },
  });
  return { ok: true };
}
