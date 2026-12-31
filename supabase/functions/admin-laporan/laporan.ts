import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { asRaw, optionalDate, text } from "../_shared/input.ts";
import { readAllPages } from "../_shared/paged.ts";

type Row = Record<string, unknown>;

function check(error: unknown) {
  if (error) throw error;
}

async function rpc(db: SupabaseClient, name: string, args?: Row) {
  const { data, error } = await db.rpc(name, args);
  check(error);
  return data;
}

export async function historyList(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const dateFrom = optionalDate(r.dateFrom);
  const dateTo = optionalDate(r.dateTo);
  const category = typeof r.category === "string" ? r.category : "all";
  let q = db
    .from("product_history")
    .select("*")
    .order("changed_at", { ascending: false })
    .limit(500);
  if (category && category !== "all") q = q.eq("category", category);
  if (dateFrom) q = q.gte("changed_at", `${dateFrom}T00:00:00`);
  if (dateTo) q = q.lte("changed_at", `${dateTo}T23:59:59`);
  const { data, error } = await q;
  check(error);
  return data ?? [];
}

export async function historyByKode(db: SupabaseClient, raw: unknown) {
  const kode = asRaw(raw).kode;
  if (typeof kode !== "string" || !kode) return [];
  const { data, error } = await db
    .from("product_history")
    .select("*")
    .eq("kode", kode)
    .order("changed_at", { ascending: true });
  check(error);
  return data ?? [];
}

export async function historyDelete(db: SupabaseClient, raw: unknown) {
  const id = text(asRaw(raw).id, "Riwayat tidak ditemukan.");
  const { error } = await db.from("product_history").delete().eq("id", id);
  check(error);
  return { ok: true };
}

export async function notifList(db: SupabaseClient, raw: unknown) {
  const limit = asRaw(raw).limit;
  return (
    (await rpc(db, "get_my_notifications", {
      p_limit: typeof limit === "number" ? limit : 100,
    })) ?? []
  );
}

export async function notifSeen(db: SupabaseClient) {
  await rpc(db, "mark_notifications_seen");
  return { ok: true };
}

export async function notifRead(db: SupabaseClient, raw: unknown) {
  await rpc(db, "mark_notification_read", {
    p_id: text(asRaw(raw).id, "Notifikasi tidak ditemukan."),
  });
  return { ok: true };
}

export async function visitStats(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  return rpc(db, "get_visit_stats", { p_start: r.start ?? null, p_end: r.end ?? null });
}

export async function bepSources(db: SupabaseClient) {
  const [biayaRes, salesRes, hppRes, utangPembelianRes, utangPinjamRes] = await Promise.all([
    db.from("lokasi_pasar_biaya").select("*"),
    readAllPages((from, to) =>
      db
        .from("sales")
        .select("date, location, type, discount, items")
        .order("date", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    ).then(
      (data) => ({ data, error: null }),
      (error) => ({ data: null, error }),
    ),
    db.from("hpp_template").select("total_hpp"),
    db.from("bahan_pembelian").select("total_harga, jatuh_tempo").eq("status_bayar", "belum"),
    db
      .from("bahan_pinjam")
      .select("total_harga, jatuh_tempo")
      .eq("status_bayar", "belum")
      .eq("arah_pinjam", "masuk"),
  ]);
  check(biayaRes.error);
  check(salesRes.error);
  check(hppRes.error);
  if (utangPembelianRes.error) console.error("[BEP] bahan_pembelian:", utangPembelianRes.error);
  if (utangPinjamRes.error) console.error("[BEP] bahan_pinjam:", utangPinjamRes.error);
  return {
    biayaRows: biayaRes.data ?? [],
    salesRows: salesRes.data ?? [],
    hppTotals: ((hppRes.data ?? []) as { total_hpp: number | null }[]).map((t) => t.total_hpp ?? 0),
    utangRows: [...(utangPembelianRes.data ?? []), ...(utangPinjamRes.data ?? [])],
  };
}

export async function bepSaveBiaya(db: SupabaseClient, raw: unknown) {
  const payloads = asRaw(raw).payloads;
  if (!Array.isArray(payloads)) throw new Error("Data biaya pasar tidak valid.");
  for (const item of payloads) {
    const p = asRaw(item);
    const { error } = await db.from("lokasi_pasar_biaya").upsert(
      {
        lokasi: text(p.lokasi, "Lokasi wajib diisi."),
        transport_per_trip: Number(p.transport_per_trip) || 0,
        sewa_lapak_per_tahun: Number(p.sewa_lapak_per_tahun) || 0,
        updated_at: typeof p.updated_at === "string" ? p.updated_at : new Date().toISOString(),
      },
      { onConflict: "lokasi" },
    );
    check(error);
  }
  return { ok: true };
}

export async function keuanganSales(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const from = optionalDate(r.from);
  const to = optionalDate(r.to);
  if (!from || !to) throw new Error("Periode laporan tidak valid.");
  return readAllPages<Row>((start, end) =>
    db
      .from("sales")
      .select("id, date, created_at, type, total, discount, items")
      .gte("date", from)
      .lte("date", to)
      .order("created_at", { ascending: false })
      .range(start, end),
  );
}
