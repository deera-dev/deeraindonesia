import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { asRaw, optionalDate, optionalText, text } from "../_shared/input.ts";
import { readAllPages } from "../_shared/paged.ts";

const LOCATIONS = ["gudang", "cideng", "tegalgubug"];

type Row = Record<string, unknown>;

export async function requireUser(db: SupabaseClient) {
  const { data } = await db.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Keluar lalu masuk lagi.");
}

async function rpc(db: SupabaseClient, name: string, args?: Row) {
  const { data, error } = await db.rpc(name, args);
  if (error) throw error;
  return data;
}

export async function pasarRestock(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const market = optionalText(r.market);
  if (!market) return { restock: [], tidak_bergerak: [] };
  const target = typeof r.target === "number" ? r.target : 0;
  const data = await rpc(db, "get_pasar_restock", { p_market: market, p_target: target });
  return data ?? { restock: [], tidak_bergerak: [] };
}

export async function moveLokasi(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const from = r.fromLocation;
  const to = r.toLocation;
  if (typeof from !== "string" || typeof to !== "string") throw new Error("Lokasi tidak valid.");
  if (!LOCATIONS.includes(from) || !LOCATIONS.includes(to)) throw new Error("Lokasi tidak valid.");
  if (from === to) throw new Error("Lokasi asal dan tujuan tidak boleh sama.");
  return rpc(db, "move_stok_lokasi", { p_from: from, p_to: to });
}

export async function bukuPotongan(db: SupabaseClient) {
  let tableError = false;
  const [stokRows, expectedRows, soldMap, dikirimMap] = await Promise.all([
    readAllPages<Row>((from, to) =>
      db
        .from("stok_warna")
        .select("kode, size, warna, gudang, cideng, tegalgubug")
        .order("id")
        .range(from, to),
    ),
    readAllPages<Row>((from, to) =>
      db
        .from("expected_stok")
        .select("kode, size, warna, expected_qty")
        .order("id")
        .range(from, to),
    ).catch((err) => {
      if ((err as { code?: string })?.code !== "42P01") throw err;
      tableError = true;
      return [] as Row[];
    }),
    rpc(db, "get_sold_summary_by_variant").catch(() => null),
    rpc(db, "get_keep_terkirim_summary_by_variant").catch(() => null),
  ]);
  return {
    stokRows,
    expectedRows,
    soldMap: soldMap ?? {},
    dikirimMap: dikirimMap ?? {},
    tableError,
  };
}

export async function saveExpected(db: SupabaseClient, raw: unknown) {
  const list = asRaw(raw).rows;
  if (!Array.isArray(list)) throw new Error("Data buku potongan tidak valid.");
  const now = new Date().toISOString();
  const rows = list.map((item) => {
    const r = asRaw(item);
    if (typeof r.expected_qty !== "number") throw new Error("Jumlah potongan tidak valid.");
    return {
      kode: text(r.kode, "Kode produk wajib diisi."),
      size: text(r.size, "Ukuran wajib diisi."),
      warna: text(r.warna, "Warna wajib diisi."),
      expected_qty: r.expected_qty,
      updated_at: now,
    };
  });
  const { error } = await db.from("expected_stok").upsert(rows, { onConflict: "kode,size,warna" });
  if (error) throw error;
  return rows;
}

export async function benarkanSumber(db: SupabaseClient) {
  const [products, stokRows, batches] = await Promise.all([
    readAllPages<Row>((from, to) =>
      db.from("products").select("kode, nama, image, variants").order("kode").range(from, to),
    ),
    readAllPages<Row>((from, to) =>
      db
        .from("stok_warna")
        .select("kode, size, warna, gudang, cideng, tegalgubug, ngorder, updated_at")
        .order("id")
        .range(from, to),
    ),
    readAllPages<Row>((from, to) =>
      db.from("produksi_batch").select("kode_produk, sizes").order("id").range(from, to),
    ),
  ]);
  return { products, stokRows, batches };
}

export async function listPengiriman(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const dateFrom = optionalDate(r.dateFrom);
  const dateTo = optionalDate(r.dateTo);
  let q = db.from("pengiriman").select("*").order("created_at", { ascending: false });
  if (dateFrom) q = q.gte("tanggal", dateFrom);
  if (dateTo) q = q.lte("tanggal", dateTo);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

function pengirimanArgs(raw: unknown) {
  const r = asRaw(raw);
  return {
    p_tanggal: r.tanggal,
    p_nama_penerima: r.namaPenerima,
    p_no_telp_penerima: r.noTelpPenerima ?? null,
    p_alamat: r.alamat ?? null,
    p_pelanggan_id: r.pelangganId ?? null,
    p_jumlah_karung: r.jumlahKarung,
    p_isi_karung: r.isiKarung ?? null,
    p_nama_ekspedisi: r.namaEkspedisi,
    p_nama_pengirim: r.namaPengirim,
  };
}

export async function createPengiriman(db: SupabaseClient, raw: unknown) {
  return rpc(db, "create_pengiriman", pengirimanArgs(raw));
}

export async function updatePengiriman(db: SupabaseClient, raw: unknown) {
  const id = text(asRaw(raw).id, "Pengiriman tidak ditemukan.");
  return rpc(db, "update_pengiriman", { p_id: id, ...pengirimanArgs(raw) });
}

export async function deletePengiriman(db: SupabaseClient, raw: unknown) {
  const id = text(asRaw(raw).id, "Pengiriman tidak ditemukan.");
  const { error } = await db.from("pengiriman").delete().eq("id", id);
  if (error) throw error;
  return { ok: true };
}
