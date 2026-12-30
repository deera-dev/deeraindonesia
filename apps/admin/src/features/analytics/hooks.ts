import { useCallback, useMemo } from "react";
import {
  CRITICAL_COVER_DAYS,
  DEAD_STOCK_DAYS,
  FORECAST_ALPHA_DEFAULT,
  FORECAST_GRANULARITY_DEFAULT,
  FORECAST_LOOKBACK_PERIODS_DEFAULT,
  FORECAST_RESTOCK_HORIZON_PERIODS_DEFAULT,
  LOW_STOCK_COVER_DAYS,
  OVERSTOCK_COVER_DAYS,
  RESTOCK_TARGET_DAYS,
} from "./constants";
import { type Range, rangeBefore } from "./periods";
import {
  useAnalyticsAdvancedQuery,
  useAnalyticsBepHarianQuery,
  useAnalyticsCustomersQuery,
  useAnalyticsForecastQuery,
  useAnalyticsInventoryQuery,
  useAnalyticsMarketDetailQuery,
  useAnalyticsMarketsQuery,
  useAnalyticsOverviewQuery,
  useAnalyticsProductionQuery,
  useAnalyticsProductsQuery,
  useAnalyticsTrendQuery,
  useSoldWithoutCostQuery,
  useTagihanJatuhTempoQuery,
} from "./queries";
import type { MarketSummaryRow } from "./schema";
import { useAnalyticsFilterStore } from "./store";
import { countWithoutCost } from "./unknownCost";
import { useStockReport } from "./useStockReport";
import {
  buildBepHarian,
  buildBiggestOpportunity,
  buildBiggestRisk,
  buildBusinessHealth,
  buildExecutiveInsights,
  buildRecommendations,
  fullWeeks,
} from "./utils";

export { leftText } from "./stockActions";
export { useStockReport };

export function useAnalyticsFilter() {
  const filter = useAnalyticsFilterStore((s) => s.filter);
  const granularity = useAnalyticsFilterStore((s) => s.granularity);
  const datePreset = useAnalyticsFilterStore((s) => s.datePreset);
  const setDateRange = useAnalyticsFilterStore((s) => s.setDateRange);
  const setLocation = useAnalyticsFilterStore((s) => s.setLocation);
  const setKode = useAnalyticsFilterStore((s) => s.setKode);
  const setGranularity = useAnalyticsFilterStore((s) => s.setGranularity);
  const setDatePreset = useAnalyticsFilterStore((s) => s.setDatePreset);
  const resetFilter = useAnalyticsFilterStore((s) => s.resetFilter);

  return {
    filter,
    granularity,
    datePreset,
    setDateRange,
    setLocation,
    setKode,
    setGranularity,
    setDatePreset,
    resetFilter,
  };
}

/** Counts pieces sold without an HPP in a range of days. 0 also while that isn't known. */
export function usePiecesWithoutCost() {
  const { filter } = useAnalyticsFilter();
  const { data } = useSoldWithoutCostQuery();
  const { kode } = filter;
  return useCallback(
    (range: Range, location: string | null | undefined = filter.location) =>
      countWithoutCost(data ?? [], { ...range, location, kode }),
    [data, filter.location, kode],
  );
}

/** Sales per market in the same number of days before, to say whether a market goes up or down. */
export function useMarketsBefore(): Record<string, MarketSummaryRow> {
  const { filter } = useAnalyticsFilter();
  const before = rangeBefore(filter);
  const { data } = useAnalyticsMarketsQuery({
    fromDate: before?.fromDate ?? "",
    toDate: before?.toDate ?? "",
    kode: filter.kode,
  });
  return useMemo(
    () => Object.fromEntries((data?.markets ?? []).map((m) => [m.location, m])),
    [data],
  );
}

/** One code in the period on screen, from the same report as Ringkasan Penjualan. */
export function useCodeReport(kode: string | null, market?: string | null) {
  const { filter } = useAnalyticsFilter();
  const { data: withoutCost } = useSoldWithoutCostQuery();
  const location = market ?? filter.location;
  const range = kode ? { fromDate: filter.fromDate, toDate: filter.toDate } : null;
  const before = range && rangeBefore(range);
  const now = useAnalyticsOverviewQuery({
    fromDate: range?.fromDate ?? "",
    toDate: range?.toDate ?? "",
    location,
    kode,
  });
  const earlier = useAnalyticsOverviewQuery({
    fromDate: before?.fromDate ?? "",
    toDate: before?.toDate ?? "",
    location,
    kode,
  });
  return {
    range,
    location,
    kpi: now.data?.kpi ?? null,
    markets: now.data?.marketSummary ?? [],
    revenueBefore: earlier.data?.kpi.totalRevenue ?? null,
    piecesWithoutCost: range
      ? countWithoutCost(withoutCost ?? [], { ...range, location, kode })
      : 0,
    loading: now.isLoading,
    error: now.error,
    refetch: now.refetch,
  };
}

export function useAnalyticsOverview() {
  const { filter } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useAnalyticsOverviewQuery(filter);

  return {
    kpi: data?.kpi ?? {
      totalRevenue: 0,
      totalProfit: 0,
      totalQty: 0,
      totalTransaksi: 0,
      totalCustomer: 0,
      aov: 0,
    },
    quickInsight: data?.quickInsight ?? {
      produkTerlaris: null,
      produkProfitTertinggi: null,
      pasarTerbaik: null,
      customerTerbaik: null,
    },
    marketSummary: data?.marketSummary ?? [],
    loading: isLoading,
    error,
    refetch,
  };
}

export function useAnalyticsTrend() {
  const { filter, granularity } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useAnalyticsTrendQuery({ ...filter, granularity });

  return {
    granularity: data?.granularity ?? granularity,
    buckets: data?.buckets ?? [],
    topProductTrend: data?.topProductTrend ?? [],
    marketTrend: data?.marketTrend ?? [],
    loading: isLoading,
    error,
    refetch,
  };
}

export function useAnalyticsProducts() {
  const { filter } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useAnalyticsProductsQuery({
    ...filter,
    lowStockCoverDays: LOW_STOCK_COVER_DAYS,
  });

  return {
    leaderboard: data?.leaderboard ?? {
      terlaris: [],
      omsetTertinggi: [],
      profitTertinggi: [],
      marginTertinggi: [],
      marginTerendah: [],
    },
    harga: data?.harga ?? {
      hppTertinggi: [],
      hppTerendah: [],
      hargaJualTertinggi: [],
      hargaJualTerendah: [],
    },
    movement: data?.movement ?? { fastMoving: [], slowMoving: [] },
    inventory: data?.inventory ?? {
      stokTerbanyak: [],
      stokHampirHabis: [],
      tidakPernahTerjual: [],
      tidakAdaPenjualanPeriode: [],
    },
    loading: isLoading,
    error,
    refetch,
  };
}

export function useAnalyticsMarkets() {
  const { filter } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useAnalyticsMarketsQuery({
    fromDate: filter.fromDate,
    toDate: filter.toDate,
    kode: filter.kode,
  });

  return {
    markets: data?.markets ?? [],
    loading: isLoading,
    error,
    refetch,
  };
}

export function useBepHarianPasar() {
  const { filter } = useAnalyticsFilter();
  const { data } = useAnalyticsBepHarianQuery({ fromDate: filter.fromDate, toDate: filter.toDate });
  return useMemo(() => buildBepHarian(data), [data]);
}

export function useAnalyticsMarketDetail(market: string | null | undefined) {
  const { filter } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useAnalyticsMarketDetailQuery({
    market,
    fromDate: filter.fromDate,
    toDate: filter.toDate,
    kode: filter.kode,
  });

  return {
    revenue: data?.revenue ?? 0,
    profit: data?.profit ?? 0,
    qty: data?.qty ?? 0,
    customer: data?.customer ?? 0,
    produkTerlaris: data?.produkTerlaris ?? [],
    trend: data?.trend ?? { granularity: "day", buckets: [], topProductTrend: [], marketTrend: [] },
    loading: isLoading,
    error,
    refetch,
  };
}

export function useAnalyticsCustomers() {
  const { filter } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useAnalyticsCustomersQuery(filter);

  return {
    leaderboard: data?.leaderboard ?? {
      revenueTertinggi: [],
      profitTertinggi: [],
      qtyTerbanyak: [],
    },
    insight: data?.insight ?? {
      customerBaru: 0,
      repeatCustomer: 0,
      avgOrder: 0,
      ltv: 0,
      anonymousTransactionCount: 0,
      anonymousRevenue: 0,
    },
    ranking: data?.ranking ?? [],
    loading: isLoading,
    error,
    refetch,
  };
}

export function useAnalyticsAdvanced() {
  const { filter } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useAnalyticsAdvancedQuery(filter);

  return {
    kpi: data?.kpi ?? {
      returnRate: 0,
      returnRevenueImpact: 0,
      overallMarginPct: 0,
      avgBasketSize: 0,
      avgItemPerTransaksi: 0,
    },
    growth: data?.growth ?? { topGrowth: [], topDeclining: [] },
    contribution: data?.contribution ?? { revenueByProduct: [], profitByProduct: [] },
    productMix: data?.productMix ?? [],
    pareto: data?.pareto ?? { items: [], productsFor80Pct: 0, totalProducts: 0 },
    newVsReturning: data?.newVsReturning ?? {
      newRevenue: 0,
      returningRevenue: 0,
      anonymousRevenue: 0,
      newCustomerCount: 0,
      returningCustomerCount: 0,
    },
    weekdayPerformance: data?.weekdayPerformance ?? [],
    hourlyPerformance: data?.hourlyPerformance ?? [],
    periodComparison: data?.periodComparison ?? { mom: null, yoy: null, wow: null },
    abcClassification: data?.abcClassification ?? {
      thresholds: { aMaxCumulativePct: 80, bMaxCumulativePct: 95 },
      a: { count: 0, revenuePct: 0 },
      b: { count: 0, revenuePct: 0 },
      c: { count: 0, revenuePct: 0 },
    },
    revenueConcentration: data?.revenueConcentration ?? { top5Pct: 0, top10Pct: 0 },
    customerConcentration: data?.customerConcentration ?? {
      top5Pct: 0,
      top5CustomerCount: 0,
      totalIdentifiedCustomers: 0,
    },
    marketConcentration: data?.marketConcentration ?? [],
    marginRisk: data?.marginRisk ?? {
      lowMarginThresholdPct: 10,
      negativeMarginProducts: [],
      lowMarginProducts: [],
    },
    salesDistribution: data?.salesDistribution ?? {
      weekday: { revenue: 0, profit: 0, qty: 0, transaksi: 0 },
      weekend: { revenue: 0, profit: 0, qty: 0, transaksi: 0 },
    },
    loading: isLoading,
    error,
    refetch,
  };
}

export function useAnalyticsInventory() {
  const { filter } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useAnalyticsInventoryQuery({
    ...filter,
    lowStockCoverDays: LOW_STOCK_COVER_DAYS,
    criticalCoverDays: CRITICAL_COVER_DAYS,
    overstockCoverDays: OVERSTOCK_COVER_DAYS,
    deadStockDays: DEAD_STOCK_DAYS,
    restockTargetDays: RESTOCK_TARGET_DAYS,
  });

  return {
    summary: data?.summary ?? {
      totalInventoryValue: 0,
      totalSkuWithStock: 0,
      avgDailyCogs: 0,
      daysOfInventory: 0,
      inventoryTurnover: 0,
      method: "days_of_inventory_from_current_stock_and_period_cogs",
    },
    loading: isLoading,
    error,
    refetch,
  };
}

export function useAnalyticsForecast() {
  const { filter } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useAnalyticsForecastQuery({
    ...filter,
    ...fullWeeks(filter),
    granularity: FORECAST_GRANULARITY_DEFAULT,
    alpha: FORECAST_ALPHA_DEFAULT,
    lookbackPeriods: FORECAST_LOOKBACK_PERIODS_DEFAULT,
    restockHorizonPeriods: FORECAST_RESTOCK_HORIZON_PERIODS_DEFAULT,
  });

  const emptySeries = { history: [], ma: null, wma: null, es: null };

  return {
    meta: data?.meta ?? {
      granularity: FORECAST_GRANULARITY_DEFAULT,
      historyBucketCount: 0,
      alpha: FORECAST_ALPHA_DEFAULT,
      lookbackPeriods: FORECAST_LOOKBACK_PERIODS_DEFAULT,
      nextPeriodeLabel: null,
    },
    revenueForecast: data?.revenueForecast ?? emptySeries,
    profitForecast: data?.profitForecast ?? emptySeries,
    salesForecast: data?.salesForecast ?? emptySeries,
    customerForecast: data?.customerForecast ?? emptySeries,
    productDemandForecast: data?.productDemandForecast ?? [],
    restockForecast: data?.restockForecast ?? [],
    loading: isLoading,
    error,
    refetch,
  };
}

export function useAnalyticsProduction() {
  const { filter } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useAnalyticsProductionQuery({
    fromDate: filter.fromDate,
    toDate: filter.toDate,
    kode: filter.kode,
  });

  return {
    batches: data?.batches ?? [],
    ringkasan: data?.ringkasan ?? {
      totalBatch: 0,
      totalBaju: 0,
      totalModal: 0,
      hppAvg: 0,
      hargaJualAvg: 0,
      avgSellThroughPct: 0,
      batchesMissingHpp: 0,
    },
    totalAllTime: data?.totalAllTime ?? { totalBatch: 0, totalBaju: 0, totalModal: 0 },
    bahanUsage: data?.bahanUsage ?? [],
    bahanUsageByJenis: data?.bahanUsageByJenis ?? [],
    dataQuality: data?.dataQuality ?? { batchesMissingHpp: 0, batchesTotal: 0 },
    loading: isLoading,
    error,
    refetch,
  };
}

export function useTagihanJatuhTempo() {
  const { filter } = useAnalyticsFilter();
  const { data, isLoading, error, refetch } = useTagihanJatuhTempoQuery({
    fromDate: filter.fromDate,
    toDate: filter.toDate,
  });

  return { tagihan: data ?? [], loading: isLoading, error, refetch };
}

export function useAnalyticsExecutive() {
  const overview = useAnalyticsOverview();
  const advanced = useAnalyticsAdvanced();
  const customers = useAnalyticsCustomers();
  const inventory = useAnalyticsInventory();
  const forecast = useAnalyticsForecast();
  const stock = useStockReport();

  const loading =
    overview.loading ||
    advanced.loading ||
    customers.loading ||
    inventory.loading ||
    forecast.loading ||
    stock.loading;
  const error = overview.error || advanced.error;

  function refetch() {
    overview.refetch();
    advanced.refetch();
    customers.refetch();
    inventory.refetch();
    forecast.refetch();
    stock.refetch();
  }

  const businessHealth = buildBusinessHealth({
    momPctChange: advanced.periodComparison.mom?.pctChange ?? null,
    overallMarginPct: advanced.kpi.overallMarginPct,
    returnRate: advanced.kpi.returnRate,
    idleCount: stock.states.idle,
    slowCount: stock.states.slow,
  });

  return {
    kpi: {
      revenue: overview.kpi.totalRevenue,
      profit: overview.kpi.totalProfit,
      marginPct: advanced.kpi.overallMarginPct,
      growthMomPct: advanced.periodComparison.mom?.pctChange ?? null,
      customer: overview.kpi.totalCustomer,
      transaksi: overview.kpi.totalTransaksi,
      repeatCustomer: customers.insight.repeatCustomer,
    },
    businessHealth,
    bestProduct: overview.quickInsight.produkTerlaris,
    bestCustomer: overview.quickInsight.customerTerbaik,
    bestMarket: overview.quickInsight.pasarTerbaik,
    biggestOpportunity: buildBiggestOpportunity(stock.plan.toRemake),
    biggestRisk: buildBiggestRisk({
      idle: stock.facts.filter((f) => f.state === "idle"),
      atLoss: stock.plan.atLoss,
    }),
    insights: buildExecutiveInsights({
      overview,
      advanced,
      idleCount: stock.states.idle,
      forecast,
    }),
    recommendations: buildRecommendations({
      marketConcentration: advanced.marketConcentration,
      atLoss: stock.plan.atLoss,
      piledUp: stock.facts.filter((f) => f.state === "slow" || f.state === "idle"),
      toRemake: stock.plan.toRemake,
    }),
    forecastSummary: {
      meta: forecast.meta,
      revenue: forecast.revenueForecast,
      profit: forecast.profitForecast,
      sales: forecast.salesForecast,
    },
    inventorySummary: {
      totalInventoryValue: inventory.summary.totalInventoryValue,
      daysOfInventory: inventory.summary.daysOfInventory,
    },
    /** Fails on its own, so the figures of the other reports still show. */
    stock: { actions: stock.actions, error: stock.error, refetch: stock.refetch },
    /** The main figures are there, but some of the others would read as 0. */
    incomplete: Boolean(customers.error || inventory.error || forecast.error),
    loading,
    error,
    refetch,
  };
}
