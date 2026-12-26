import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { logHistory } from "../_shared/history.ts";
import { asRaw, optionalText, text } from "../_shared/input.ts";
import { readAllPages } from "../_shared/paged.ts";

type Row = Record<string, unknown>;
type Location = "gudang" | "cideng" | "tegalgubug" | "ngorder";

const LOCATIONS: Location[] = ["gudang", "cideng", "tegalgubug", "ngorder"];
const KOLASE_ROLES = ["kolase_pilihan", "kolase_warna"];

function kodeOf(raw: unknown) {
  return text(asRaw(raw).kode, "Kode produk wajib diisi.");
}

async function rpcOr<T>(db: SupabaseClient, name: string, args: Row | undefined, fallback: T) {
  const { data, error } = await db.rpc(name, args);
  if (error) {
    console.error(`[${name}] error:`, error);
    return fallback;
  }
  return (data ?? fallback) as T;
}

export const stockSummary = (db: SupabaseClient) => rpcOr(db, "get_stock_summary", undefined, {});
export const soldQty = (db: SupabaseClient) => rpcOr(db, "get_product_sold_qty", undefined, {});
export const belumKePasar = (db: SupabaseClient) =>
  rpcOr(db, "get_kode_belum_ke_pasar", undefined, {});

export function badges(db: SupabaseClient, raw: unknown) {
  const days = asRaw(raw).days;
  return rpcOr(db, "refresh_product_badges", { p_days: typeof days === "number" ? days : 30 }, {});
}

export const priceHistory = (db: SupabaseClient, raw: unknown) =>
  rpcOr(db, "get_product_price_history", { p_kode: kodeOf(raw) }, []);
export const achievements = (db: SupabaseClient, raw: unknown) =>
  rpcOr(db, "get_product_achievements", { p_kode: kodeOf(raw) }, []);
export const badgeHistory = (db: SupabaseClient, raw: unknown) =>
  rpcOr(db, "get_product_badge_history", { p_kode: kodeOf(raw) }, []);
export const salesByKode = (db: SupabaseClient, raw: unknown) =>
  rpcOr(db, "get_sales_summary_by_product", { p_kode: kodeOf(raw) }, {});
export const dikirimByKode = (db: SupabaseClient, raw: unknown) =>
  rpcOr(db, "get_keep_terkirim_summary_by_product", { p_kode: kodeOf(raw) }, {});

export async function badgeReason(db: SupabaseClient, raw: unknown) {
  const rows = await rpcOr<Row[]>(
    db,
    "get_product_badge_reason",
    { p_kode: kodeOf(raw), p_days: 30 },
    [],
  );
  return rows[0] ?? null;
}

export async function salesDetail(db: SupabaseClient, raw: unknown) {
  const rows = await rpcOr<Row[]>(db, "get_sales_detail_by_product", { p_kode: kodeOf(raw) }, []);
  return rows.map((r) => ({
    id: r.id,
    created_at: r.created_at,
    buyer_name: r.buyer_name,
    buyer_hp: r.buyer_hp,
    location: r.location,
    qty: r.qty,
  }));
}

export async function kolase(db: SupabaseClient) {
  const [setsRes, gensRes] = await Promise.all([
    db.from("ai_generation_sets").select("id, product_kode"),
    db
      .from("ai_generations")
      .select("generation_set_id, image_role, output_image_url, output_thumb_url, created_at")
      .in("image_role", KOLASE_ROLES)
      .eq("status", "completed")
      .order("created_at", { ascending: false }),
  ]);
  if (setsRes.error) throw setsRes.error;
  if (gensRes.error) throw gensRes.error;
  const setToKode = new Map<string, string>(
    ((setsRes.data ?? []) as { id: string; product_kode: string }[]).map((s) => [
      s.id,
      s.product_kode,
    ]),
  );
  const gens = (gensRes.data ?? []) as {
    generation_set_id: string;
    image_role: string;
    output_image_url: string | null;
    output_thumb_url: string | null;
  }[];
  const byKode: Record<string, { image: string; thumb: string }> = {};
  for (const role of KOLASE_ROLES) {
    for (const g of gens) {
      if (g.image_role !== role) continue;
      const kode = setToKode.get(g.generation_set_id);
      const image = g.output_image_url || g.output_thumb_url;
      if (!kode || !image || byKode[kode]) continue;
      byKode[kode] = { image, thumb: g.output_thumb_url || image };
    }
  }
  return byKode;
}

export async function stokWarnaByKode(db: SupabaseClient, raw: unknown) {
  const { data } = await db
    .from("stok_warna")
    .select("size, warna, gudang, cideng, tegalgubug, ngorder")
    .eq("kode", kodeOf(raw));
  const map: Record<string, Record<string, Record<Location, unknown>>> = {};
  for (const row of (data ?? []) as Row[]) {
    const size = String(row.size);
    map[size] ??= {};
    map[size][String(row.warna)] = {
      gudang: row.gudang,
      cideng: row.cideng,
      tegalgubug: row.tegalgubug,
      ngorder: row.ngorder,
    };
  }
  return map;
}

export async function producedByKode(db: SupabaseClient, raw: unknown) {
  const { data, error } = await db
    .from("produksi_batch")
    .select("sizes")
    .eq("kode_produk", kodeOf(raw));
  if (error || !data) return {};
  const map: Record<string, number> = {};
  for (const batch of data as { sizes?: { size?: string; warna?: { qty?: unknown }[] }[] }[]) {
    for (const { size, warna } of batch.sizes ?? []) {
      if (!size) continue;
      const qty = (warna ?? []).reduce((s, w) => s + (Number(w.qty) || 0), 0);
      map[size] = (map[size] ?? 0) + qty;
    }
  }
  return map;
}

export function returRows(db: SupabaseClient, raw: unknown) {
  const kode = optionalText(asRaw(raw).kode);
  return readAllPages<Row>((from, to) => {
    let q = db.from("sales").select("id, items").eq("type", "retur");
    if (kode) q = q.contains("items", JSON.stringify([{ kode }]));
    return q.order("id").range(from, to);
  });
}

export async function stokWarnaRows(db: SupabaseClient, raw: unknown) {
  const size = text(asRaw(raw).size, "Ukuran wajib diisi.");
  const { data, error } = await db
    .from("stok_warna")
    .select("warna, gudang, cideng, tegalgubug, ngorder, updated_at")
    .eq("kode", kodeOf(raw))
    .eq("size", size);
  if (error) throw error;
  return data ?? [];
}

export async function polaBukuPotongan(db: SupabaseClient, raw: unknown) {
  const kode = optionalText(asRaw(raw).kode);
  const rpc = async (name: string) => {
    const { data, error } = await db.rpc(name);
    if (error) throw error;
    return data ?? {};
  };
  const [expectedRows, soldMap, dikirimMap] = await Promise.all([
    readAllPages<Row>((from, to) => {
      let q = db.from("expected_stok").select("kode, size, warna, expected_qty");
      if (kode) q = q.eq("kode", kode);
      return q.order("id").range(from, to);
    }),
    rpc("get_sold_summary_by_variant"),
    rpc("get_keep_terkirim_summary_by_variant"),
  ]);
  return { expectedRows, soldMap, dikirimMap };
}

export async function toggleDiscontinued(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const kode = kodeOf(raw);
  if (typeof r.discontinued !== "boolean") throw new Error("Status produk tidak valid.");
  const discontinued = r.discontinued;
  const { error } = await db
    .from("products")
    .update({ discontinued, discontinued_at: discontinued ? new Date().toISOString() : null })
    .eq("kode", kode);
  if (error) throw error;
  await logHistory(db, {
    action: discontinued ? "nonaktifkan" : "aktifkan",
    category: "produk",
    kode,
    nama: optionalText(r.nama) ?? kode,
    snapshot: { discontinued },
  });
  return { ok: true };
}

type Change = { warna: string; location: Location; from: number; to: number };

function parseChanges(value: unknown): Change[] {
  if (!Array.isArray(value)) throw new Error("Perubahan stok tidak valid.");
  return value.map((item) => {
    const c = asRaw(item);
    if (
      typeof c.warna !== "string" ||
      !LOCATIONS.includes(c.location as Location) ||
      typeof c.from !== "number" ||
      typeof c.to !== "number" ||
      !Number.isInteger(c.to) ||
      c.to < 0
    ) {
      throw new Error("Perubahan stok tidak valid.");
    }
    return { warna: c.warna, location: c.location as Location, from: c.from, to: c.to };
  });
}

export async function koreksiStok(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const kode = kodeOf(raw);
  const size = text(r.size, "Ukuran wajib diisi.");
  const changes = parseChanges(r.changes);
  if (changes.length === 0) return { ok: true };
  const rows = (Array.isArray(r.rows) ? r.rows : []).map(asRaw);
  const now = new Date().toISOString();
  const toByWarna: Record<string, Partial<Record<Location, number>>> = {};
  for (const c of changes) (toByWarna[c.warna] ??= {})[c.location] = c.to;
  const upsertRows = Object.entries(toByWarna).map(([warna, overrides]) => {
    const row = rows.find((x) => x.warna === warna) ?? {};
    const value = (loc: Location) => overrides[loc] ?? (row[loc] as number | undefined) ?? 0;
    return {
      kode,
      size,
      warna,
      gudang: value("gudang"),
      cideng: value("cideng"),
      tegalgubug: value("tegalgubug"),
      ngorder: value("ngorder"),
      updated_at: now,
    };
  });
  const { error } = await db
    .from("stok_warna")
    .upsert(upsertRows, { onConflict: "kode,size,warna" });
  if (error) throw error;
  const sumber = optionalText(r.sumber);
  await logHistory(db, {
    action: "koreksi-stok",
    category: "stok",
    kode,
    nama: optionalText(r.nama) ?? kode,
    snapshot: {
      size,
      changes: changes.map(({ warna, location, to }) => ({ warna, location, to })),
      ...(sumber ? { sumber } : {}),
    },
    before: {
      size,
      changes: changes.map(({ warna, location, from }) => ({ warna, location, from })),
    },
  });
  return { ok: true };
}
