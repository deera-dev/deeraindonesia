import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { asRaw, date } from "../_shared/input.ts";

const VIEWS: Record<string, string[]> = {
  overview: ["p_from", "p_to", "p_location", "p_kode"],
  trend: ["p_from", "p_to", "p_location", "p_kode", "p_granularity"],
  products: ["p_from", "p_to", "p_location", "p_kode", "p_low_stock_cover_days"],
  markets: ["p_from", "p_to", "p_kode"],
  market_detail: ["p_market", "p_from", "p_to", "p_kode"],
  customers: ["p_from", "p_to", "p_location", "p_kode"],
  advanced: ["p_from", "p_to", "p_location", "p_kode", "p_low_margin_threshold"],
  inventory: [
    "p_from",
    "p_to",
    "p_location",
    "p_kode",
    "p_low_stock_cover_days",
    "p_critical_cover_days",
    "p_overstock_cover_days",
    "p_dead_stock_days",
  ],
  forecast: [
    "p_from",
    "p_to",
    "p_location",
    "p_kode",
    "p_granularity",
    "p_alpha",
    "p_lookback_periods",
    "p_restock_horizon_periods",
  ],
  production: ["p_from", "p_to", "p_kode"],
  bep_harian: ["p_from", "p_to"],
};

export async function analytics(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const view = typeof r.view === "string" ? r.view : "";
  const keys = VIEWS[view];
  if (!keys) throw new Error("Laporan tidak dikenal.");
  const given = asRaw(r.args);
  const args = Object.fromEntries(keys.map((k) => [k, given[k] ?? null]));
  const { data } = await db.rpc(`analytics_${view}`, args);
  return data ?? null;
}

export async function tagihanJatuhTempo(db: SupabaseClient, raw: unknown) {
  const r = asRaw(raw);
  const from = date(r.fromDate);
  const to = date(r.toDate);
  const unpaid = (table: string) =>
    db
      .from(table)
      .select("*")
      .eq("status_bayar", "belum")
      .gte("jatuh_tempo", from)
      .lte("jatuh_tempo", to)
      .order("jatuh_tempo");
  const [{ data: beli }, { data: pinjam }] = await Promise.all([
    unpaid("bahan_pembelian"),
    unpaid("bahan_pinjam"),
  ]);
  return { beli: beli ?? [], pinjam: pinjam ?? [] };
}
