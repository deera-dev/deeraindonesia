import { fetchTransfers } from "@deera/shared/features/transfers/api";
import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { fetchBepSources } from "../laporan-bep/api";
import { fetchPackSources } from "../ngorder-pack/api";
import { daysAgo } from "../ngorder-pack/utils";
import { fetchKodeBelumKePasar } from "../produk/api";
import { fetchSampels } from "../produksi-sampel/api";
import type {
  AnalyticsAdvanced,
  AnalyticsBepHarian,
  AnalyticsCustomers,
  AnalyticsForecast,
  AnalyticsInventory,
  AnalyticsMarketDetail,
  AnalyticsMarkets,
  AnalyticsOverview,
  AnalyticsProduction,
  AnalyticsProducts,
  TagihanItem,
  TrendData,
} from "./schema";
import { RECENT_DAYS } from "./stockFacts";
import type { StockSources } from "./stockSchema";

/** The server answers a failed report with null, and that must not read as zeros. */
async function analyticsView<T>(view: string, args: Record<string, unknown>): Promise<T> {
  const data = await invokeEdgeFunction<T | null>("admin-laporan", "analytics", { view, args });
  if (!data) throw new Error("Laporan belum kebaca.");
  return data;
}

export async function fetchAnalyticsOverview({
  fromDate,
  toDate,
  location,
  kode,
}: {
  fromDate: string;
  toDate: string;
  location?: string | null;
  kode?: string | null;
}): Promise<AnalyticsOverview> {
  return analyticsView<AnalyticsOverview>("overview", {
    p_from: fromDate,
    p_to: toDate,
    p_location: location ?? null,
    p_kode: kode ?? null,
  });
}

export async function fetchAnalyticsTrend({
  fromDate,
  toDate,
  location,
  kode,
  granularity,
}: {
  fromDate: string;
  toDate: string;
  location?: string | null;
  kode?: string | null;
  granularity?: string;
}): Promise<TrendData> {
  return analyticsView<TrendData>("trend", {
    p_from: fromDate,
    p_to: toDate,
    p_location: location ?? null,
    p_kode: kode ?? null,
    p_granularity: granularity ?? "day",
  });
}

export async function fetchAnalyticsProducts({
  fromDate,
  toDate,
  location,
  kode,
  lowStockCoverDays,
}: {
  fromDate: string;
  toDate: string;
  location?: string | null;
  kode?: string | null;
  lowStockCoverDays?: number;
}): Promise<AnalyticsProducts> {
  return analyticsView<AnalyticsProducts>("products", {
    p_from: fromDate,
    p_to: toDate,
    p_location: location ?? null,
    p_kode: kode ?? null,
    p_low_stock_cover_days: lowStockCoverDays ?? 7,
  });
}

export async function fetchAnalyticsMarkets({
  fromDate,
  toDate,
  kode,
}: {
  fromDate: string;
  toDate: string;
  kode?: string | null;
}): Promise<AnalyticsMarkets> {
  return analyticsView<AnalyticsMarkets>("markets", {
    p_from: fromDate,
    p_to: toDate,
    p_kode: kode ?? null,
  });
}

export async function fetchAnalyticsMarketDetail({
  market,
  fromDate,
  toDate,
  kode,
}: {
  market: string;
  fromDate: string;
  toDate: string;
  kode?: string | null;
}): Promise<AnalyticsMarketDetail> {
  return analyticsView<AnalyticsMarketDetail>("market_detail", {
    p_market: market,
    p_from: fromDate,
    p_to: toDate,
    p_kode: kode ?? null,
  });
}

export async function fetchAnalyticsCustomers({
  fromDate,
  toDate,
  location,
  kode,
}: {
  fromDate: string;
  toDate: string;
  location?: string | null;
  kode?: string | null;
}): Promise<AnalyticsCustomers> {
  return analyticsView<AnalyticsCustomers>("customers", {
    p_from: fromDate,
    p_to: toDate,
    p_location: location ?? null,
    p_kode: kode ?? null,
  });
}

export async function fetchAnalyticsAdvanced({
  fromDate,
  toDate,
  location,
  kode,
  lowMarginThreshold,
}: {
  fromDate: string;
  toDate: string;
  location?: string | null;
  kode?: string | null;
  lowMarginThreshold?: number;
}): Promise<AnalyticsAdvanced> {
  return analyticsView<AnalyticsAdvanced>("advanced", {
    p_from: fromDate,
    p_to: toDate,
    p_location: location ?? null,
    p_kode: kode ?? null,
    p_low_margin_threshold: lowMarginThreshold ?? 0.1,
  });
}

export async function fetchAnalyticsInventory({
  fromDate,
  toDate,
  location,
  kode,
  lowStockCoverDays,
  criticalCoverDays,
  overstockCoverDays,
  deadStockDays,
  restockTargetDays,
}: {
  fromDate: string;
  toDate: string;
  location?: string | null;
  kode?: string | null;
  lowStockCoverDays?: number;
  criticalCoverDays?: number;
  overstockCoverDays?: number;
  deadStockDays?: number;
  restockTargetDays?: number;
}): Promise<AnalyticsInventory> {
  return analyticsView<AnalyticsInventory>("inventory", {
    p_from: fromDate,
    p_to: toDate,
    p_location: location ?? null,
    p_kode: kode ?? null,
    p_low_stock_cover_days: lowStockCoverDays ?? 7,
    p_critical_cover_days: criticalCoverDays ?? 3,
    p_overstock_cover_days: overstockCoverDays ?? 60,
    p_dead_stock_days: deadStockDays ?? 30,
    p_restock_target_days: restockTargetDays ?? 30,
  });
}

export async function fetchAnalyticsForecast({
  fromDate,
  toDate,
  location,
  kode,
  granularity,
  alpha,
  lookbackPeriods,
  restockHorizonPeriods,
}: {
  fromDate: string;
  toDate: string;
  location?: string | null;
  kode?: string | null;
  granularity?: string;
  alpha?: number;
  lookbackPeriods?: number;
  restockHorizonPeriods?: number;
}): Promise<AnalyticsForecast> {
  return analyticsView<AnalyticsForecast>("forecast", {
    p_from: fromDate,
    p_to: toDate,
    p_location: location ?? null,
    p_kode: kode ?? null,
    p_granularity: granularity ?? "week",
    p_alpha: alpha ?? 0.3,
    p_lookback_periods: lookbackPeriods ?? 8,
    p_restock_horizon_periods: restockHorizonPeriods ?? 2,
  });
}

export async function fetchAnalyticsProduction({
  fromDate,
  toDate,
  kode,
}: {
  fromDate: string;
  toDate: string;
  kode?: string | null;
}): Promise<AnalyticsProduction> {
  return analyticsView<AnalyticsProduction>("production", {
    p_from: fromDate,
    p_to: toDate,
    p_kode: kode ?? null,
  });
}

export async function fetchAnalyticsBepHarian({
  fromDate,
  toDate,
}: {
  fromDate: string;
  toDate: string;
}): Promise<AnalyticsBepHarian> {
  const data = await analyticsView<AnalyticsBepHarian>("bep_harian", {
    p_from: fromDate,
    p_to: toDate,
  });
  return { days: data.days ?? [], biaya: data.biaya ?? [] };
}

export async function fetchTagihanJatuhTempo({
  fromDate,
  toDate,
}: {
  fromDate: string;
  toDate: string;
}): Promise<TagihanItem[]> {
  const { beli, pinjam } = await invokeEdgeFunction<{ beli: TagihanItem[]; pinjam: TagihanItem[] }>(
    "admin-laporan",
    "tagihan-jatuh-tempo",
    { fromDate, toDate },
  );
  return [
    ...(beli ?? []).map((r) => ({ ...r, _type: "beli" as const })),
    ...(pinjam ?? []).map((r) => ({ ...r, _type: "pinjam" as const })),
  ].sort((a, b) => new Date(a.jatuh_tempo).getTime() - new Date(b.jatuh_tempo).getTime());
}

/** Errors go through: an empty answer would read as "nothing to do". */
export async function fetchStockSources(): Promise<StockSources> {
  const [pack, bep, notYetAt, arrived, plans] = await Promise.all([
    fetchPackSources(),
    fetchBepSources(),
    fetchKodeBelumKePasar(),
    fetchTransfers("approved", daysAgo(RECENT_DAYS)),
    fetchSampels(),
  ]);
  // The server answers a failed read of the sales with an empty list.
  if (bep.salesRows.length === 0 && pack.sales.length > 0) {
    throw new Error("Data penjualan belum kebaca semua.");
  }
  return {
    pack,
    sales: bep.salesRows,
    notYetAt: notYetAt ?? {},
    arrived,
    plans: plans ?? [],
  };
}
