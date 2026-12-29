import {
  type BiayaPasarRow,
  DEFAULT_BIAYA_PASAR,
  getHppPasarPerHari,
} from "@deera/shared/lib/bepUtils";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import {
  DEFAULT_RANGE_DAYS,
  EXECUTIVE_INSIGHT_MAX,
  EXECUTIVE_MARGIN_HEALTHY_PCT,
  EXECUTIVE_MARGIN_WARNING_PCT,
  EXECUTIVE_OPPORTUNITY_LIMIT,
  EXECUTIVE_RETURN_RATE_RISK,
  EXECUTIVE_RETURN_RATE_WARNING,
  EXECUTIVE_RISK_LIMIT,
  FOCUS,
} from "./constants";
import type {
  AnalyticsAdvanced,
  AnalyticsBepHarian,
  AnalyticsForecast,
  AnalyticsInventory,
  AnalyticsOverview,
  BusinessHealthItem,
  ForecastHistoryPoint,
  OpportunityItem,
  PrioritizedQuickActions,
  RestockForecastItem,
  RiskItem,
} from "./schema";

export function fmtRp(n: number | string | null | undefined): string {
  return `Rp ${(Number(n) || 0).toLocaleString("id-ID")}`;
}

export function fmtRpShort(n: number | string | null | undefined): string {
  const v = Number(n) || 0;
  const sign = v < 0 ? "-" : "";
  const abs = Math.abs(v);
  if (abs >= 1_000_000_000)
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  return (sign ? "-" : "") + fmtRp(abs);
}

export function fmtNumber(n: number | string | null | undefined): string {
  return (Number(n) || 0).toLocaleString("id-ID", { maximumFractionDigits: 0 });
}

export function fmtPercent(n: number | string | null | undefined): string {
  return (Number(n) || 0).toLocaleString("id-ID", { style: "percent", maximumFractionDigits: 1 });
}

export function fmtDecimal(n: number | string | null | undefined, maxFractionDigits = 2): string {
  return (Number(n) || 0).toLocaleString("id-ID", { maximumFractionDigits: maxFractionDigits });
}

export function fmtPct1(v: number | string | null | undefined): string {
  return `${v}%`;
}

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function fmtDateShort(d: string): string {
  if (!d) return "-";
  return new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export function fmtPeriode(periode: string | null | undefined, granularity: string): string {
  if (!periode) return "-";
  const d = new Date(periode);
  if (granularity === "year") return d.toLocaleDateString("id-ID", { year: "numeric" });
  if (granularity === "month")
    return d.toLocaleDateString("id-ID", { month: "short", year: "2-digit" });
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

export function localDateStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function dateRangeForDays(
  days: number,
  today: Date = new Date(),
): { fromDate: string; toDate: string } {
  const from = new Date(today);
  from.setDate(from.getDate() - (days - 1));
  return { fromDate: localDateStr(from), toDate: localDateStr(today) };
}

export function defaultDateRange(today: Date = new Date()): { fromDate: string; toDate: string } {
  return dateRangeForDays(DEFAULT_RANGE_DAYS, today);
}

export function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(dateStr).getTime() - today.getTime()) / 86400000);
}

export type HealthStatus = "green" | "yellow" | "red";

export function classifyMarginHealth(
  overallMarginPct: number | string | null | undefined,
): HealthStatus {
  const v = Number(overallMarginPct) || 0;
  if (v >= EXECUTIVE_MARGIN_HEALTHY_PCT) return "green";
  if (v >= EXECUTIVE_MARGIN_WARNING_PCT) return "yellow";
  return "red";
}

export function classifyReturnRateHealth(
  returnRate: number | string | null | undefined,
): HealthStatus {
  const v = Number(returnRate) || 0;
  if (v >= EXECUTIVE_RETURN_RATE_RISK) return "red";
  if (v >= EXECUTIVE_RETURN_RATE_WARNING) return "yellow";
  return "green";
}

export function classifyRevenueTrendHealth(pctChange: number | null | undefined): HealthStatus {
  if (pctChange == null) return "yellow";
  if (pctChange > 0) return "green";
  if (pctChange < 0) return "red";
  return "yellow";
}

export function buildBusinessHealth({
  momPctChange,
  overallMarginPct,
  returnRate,
  deadStockCount,
  overstockCount,
}: {
  momPctChange: number | null | undefined;
  overallMarginPct: number;
  returnRate: number;
  deadStockCount: number;
  overstockCount: number;
}): BusinessHealthItem[] {
  const items: BusinessHealthItem[] = [
    {
      status: classifyRevenueTrendHealth(momPctChange),
      label: "Penjualan (Bulan ke Bulan)",
      detail:
        momPctChange == null
          ? "Data belum cukup (perlu 2 bulan penuh riwayat)"
          : `${momPctChange > 0 ? "Naik" : momPctChange < 0 ? "Turun" : "Stabil"} ${Math.abs(momPctChange)}%`,
    },
    {
      status: classifyMarginHealth(overallMarginPct),
      label: "Status Keuntungan",
      detail: fmtPercent(overallMarginPct),
    },
    {
      status: classifyReturnRateHealth(returnRate),
      label: "Tingkat Retur",
      detail: fmtPercent(returnRate),
    },
  ];
  if (deadStockCount > 0) {
    items.push({
      status: "yellow",
      label: "Stok Tidak Bergerak",
      detail: `${deadStockCount} produk belum pernah terjual`,
    });
  }
  if (overstockCount > 0) {
    items.push({
      status: "yellow",
      label: "Stok Berlebih",
      detail: `${overstockCount} produk kelebihan stok`,
    });
  }
  return items;
}

export function buildBiggestOpportunity(
  restockForecast: RestockForecastItem[],
  limit: number = EXECUTIVE_OPPORTUNITY_LIMIT,
): OpportunityItem[] {
  return [...restockForecast]
    .sort((a, b) => (b.suggestedOrderQty ?? 0) - (a.suggestedOrderQty ?? 0))
    .slice(0, limit)
    .map((r) => ({
      kode: r.kode,
      detail: `Perkiraan permintaan ${r.forecastedDemandNextPeriod} pcs, stok ${r.currentStock} pcs — sarankan order ${r.suggestedOrderQty} pcs`,
    }));
}

export function buildBiggestRisk(
  {
    deadStock,
    negativeMarginProducts,
  }: {
    deadStock: Array<{ kode: string }>;
    negativeMarginProducts: Array<{ kode: string; marginPct: number }>;
  },
  limit: number = EXECUTIVE_RISK_LIMIT,
): RiskItem[] {
  const fromDeadStock: RiskItem[] = deadStock.map((d) => ({
    kode: d.kode,
    category: "Stok Tidak Bergerak",
    detail: "Belum pernah terjual",
  }));
  const fromMargin: RiskItem[] = negativeMarginProducts.map((m) => ({
    kode: m.kode,
    category: "Margin Negatif",
    detail: `${fmtDecimal(m.marginPct)}% (jual rugi)`,
  }));
  return [...fromDeadStock, ...fromMargin].slice(0, limit);
}

export function trendDirection(
  history: ForecastHistoryPoint[],
  es: number | null | undefined,
): "naik" | "turun" | "stabil" | null {
  if (es == null || !history.length) return null;
  const last = history[history.length - 1]?.value;
  if (last == null) return null;
  if (es > last) return "naik";
  if (es < last) return "turun";
  return "stabil";
}

export function buildExecutiveInsights({
  overview,
  advanced,
  inventory,
  forecast,
}: {
  overview: {
    quickInsight: Pick<AnalyticsOverview["quickInsight"], "pasarTerbaik" | "produkTerlaris">;
  };
  advanced: {
    periodComparison: Pick<AnalyticsAdvanced["periodComparison"], "mom">;
    kpi: Pick<AnalyticsAdvanced["kpi"], "overallMarginPct" | "returnRate" | "returnRevenueImpact">;
    marginRisk: Pick<AnalyticsAdvanced["marginRisk"], "negativeMarginProducts">;
    revenueConcentration: Pick<AnalyticsAdvanced["revenueConcentration"], "top5Pct">;
    newVsReturning: Pick<AnalyticsAdvanced["newVsReturning"], "newRevenue" | "returningRevenue">;
  };
  inventory: { stockHealth: Pick<AnalyticsInventory["stockHealth"], "dead"> };
  forecast: { revenueForecast: Pick<AnalyticsForecast["revenueForecast"], "history" | "es"> };
}): string[] {
  const insights: string[] = [];

  const mom = advanced.periodComparison.mom;
  if (mom) {
    insights.push(
      (Number(mom.previousRevenue) || 0) > 0
        ? `Penjualan bulan lalu ${mom.pctChange > 0 ? "naik" : mom.pctChange < 0 ? "turun" : "stabil"} ${Math.abs(mom.pctChange)}% dibanding bulan sebelumnya (${fmtRpShort(mom.previousRevenue)} → ${fmtRpShort(mom.currentRevenue)}).`
        : `Penjualan bulan lalu ${fmtRpShort(mom.currentRevenue)}. Bulan sebelumnya belum ada penjualan, jadi belum bisa dibandingkan.`,
    );
  }

  insights.push(
    `Persentase keuntungan keseluruhan saat ini ${fmtPercent(advanced.kpi.overallMarginPct)}.`,
  );

  if (overview.quickInsight.pasarTerbaik) {
    const loc = overview.quickInsight.pasarTerbaik.location as string;
    insights.push(
      `Cabang ${(LOCATION_LABELS as Record<string, string>)[loc] ?? loc} menjadi penyumbang penjualan tertinggi periode ini.`,
    );
  }

  if (overview.quickInsight.produkTerlaris) {
    insights.push(
      `${overview.quickInsight.produkTerlaris.kode} adalah produk terlaris periode ini.`,
    );
  }

  if (inventory.stockHealth.dead > 0) {
    insights.push(
      `Ada ${inventory.stockHealth.dead} produk yang belum pernah terjual (stok tidak bergerak).`,
    );
  }

  if (advanced.kpi.returnRate >= EXECUTIVE_RETURN_RATE_WARNING) {
    insights.push(
      `Tingkat retur ${fmtPercent(advanced.kpi.returnRate)} — di atas ambang wajar, ${fmtRpShort(advanced.kpi.returnRevenueImpact)} penjualan hilang karena retur.`,
    );
  }

  const revenueTrend = trendDirection(
    forecast.revenueForecast.history,
    forecast.revenueForecast.es,
  );
  if (revenueTrend) {
    insights.push(
      `Perkiraan penjualan periode berikutnya cenderung ${revenueTrend} (berdasarkan tren terbaru).`,
    );
  }

  if (advanced.marginRisk.negativeMarginProducts.length > 0) {
    insights.push(
      `Ada ${advanced.marginRisk.negativeMarginProducts.length} produk yang terjual rugi (persentase keuntungan negatif).`,
    );
  }

  insights.push(
    `5 produk teratas menyumbang ${fmtPct1(advanced.revenueConcentration.top5Pct)} dari total penjualan.`,
  );

  if (advanced.newVsReturning.newRevenue + advanced.newVsReturning.returningRevenue > 0) {
    insights.push(
      `Penjualan dari pelanggan baru ${fmtRpShort(advanced.newVsReturning.newRevenue)}, pelanggan lama ${fmtRpShort(advanced.newVsReturning.returningRevenue)}.`,
    );
  }

  return insights.slice(0, EXECUTIVE_INSIGHT_MAX);
}

export function buildRecommendations({
  advanced,
  inventory,
  forecast,
}: {
  advanced: {
    marginRisk: Pick<AnalyticsAdvanced["marginRisk"], "negativeMarginProducts">;
    marketConcentration: AnalyticsAdvanced["marketConcentration"];
  };
  inventory: {
    suggestedRestock: AnalyticsInventory["suggestedRestock"];
    stockHealth: Pick<AnalyticsInventory["stockHealth"], "overstock">;
    overstock: AnalyticsInventory["overstock"];
  };
  forecast: { restockForecast: AnalyticsForecast["restockForecast"] };
}): string[] {
  const recs: string[] = [];

  if (inventory.suggestedRestock.length > 0) {
    const kodes = inventory.suggestedRestock
      .slice(0, 3)
      .map((r) => r.kode)
      .join(", ");
    recs.push(
      `Restock produk: ${kodes}${inventory.suggestedRestock.length > 3 ? ", dan lainnya" : ""}.`,
    );
  }

  if (advanced.marginRisk.negativeMarginProducts.length > 0) {
    const kodes = advanced.marginRisk.negativeMarginProducts
      .slice(0, 3)
      .map((m) => m.kode)
      .join(", ");
    recs.push(`Evaluasi harga/modal produk yang terjual rugi: ${kodes}.`);
  }

  if (inventory.stockHealth.overstock > 0) {
    const kodes = inventory.overstock
      .slice(0, 3)
      .map((o) => o.kode)
      .join(", ");
    recs.push(
      `Kurangi/tunda produksi produk stok berlebih: ${kodes || `${inventory.stockHealth.overstock} produk`}.`,
    );
  }

  if (advanced.marketConcentration.length > 0) {
    const top = [...advanced.marketConcentration].sort((a, b) => b.value - a.value)[0];
    if (top)
      recs.push(
        `Fokuskan promosi di cabang ${(LOCATION_LABELS as Record<string, string>)[top.location] ?? top.location} (kontribusi penjualan tertinggi, ${fmtPct1(top.pct)}).`,
      );
  }

  if (forecast.restockForecast.length > 0) {
    const kodes = forecast.restockForecast
      .slice(0, 3)
      .map((r) => r.kode)
      .join(", ");
    recs.push(`Siapkan stok untuk perkiraan permintaan periode berikutnya: ${kodes}.`);
  }

  return recs;
}

export function buildPrioritizedQuickActions({
  restockCount,
  restockKodes = [],
  criticalStockCount,
  negativeMarginCount,
  lowStockCount,
  deadStockCount,
  demandTrend,
  revenueMomPctChange,
}: {
  restockCount: number;
  restockKodes?: string[];
  criticalStockCount: number;
  negativeMarginCount: number;
  lowStockCount: number;
  deadStockCount: number;
  demandTrend: "naik" | "turun" | "stabil" | null;
  revenueMomPctChange: number | null | undefined;
}): PrioritizedQuickActions {
  const tinggi: PrioritizedQuickActions["tinggi"] = [];
  const sedang: PrioritizedQuickActions["sedang"] = [];
  const rendah: PrioritizedQuickActions["rendah"] = [];

  if (restockCount > 0) {
    tinggi.push({
      label: `${restockCount} produk perlu segera ditambah stoknya.`,
      detail: restockKodes.length ? `Termasuk: ${restockKodes.join(", ")}.` : null,
      to: { section: "inventory", focus: FOCUS.restock },
    });
  }
  if (criticalStockCount > 0) {
    tinggi.push({
      label: `${criticalStockCount} produk stoknya kritis, hampir habis.`,
      detail: null,
      to: { section: "inventory", focus: FOCUS.stockShort },
    });
  }
  if (negativeMarginCount > 0) {
    tinggi.push({
      label: `${negativeMarginCount} produk terjual di bawah harga modal (rugi).`,
      detail: null,
      to: { section: "advanced", focus: FOCUS.marginRisk },
    });
  }

  if (lowStockCount > 0) {
    sedang.push({
      label: `${lowStockCount} produk stoknya mulai menipis.`,
      detail: null,
      to: { section: "inventory", focus: FOCUS.stockShort },
    });
  }
  if (deadStockCount > 0) {
    sedang.push({
      label: `${deadStockCount} produk sudah lama tidak terjual sama sekali.`,
      detail: null,
      to: { section: "inventory", focus: FOCUS.deadStock },
    });
  }

  if (demandTrend === "naik") {
    rendah.push({
      label: "Perkiraan permintaan produk meningkat pada periode berikutnya.",
      detail: null,
      to: { section: "forecast" },
    });
  }
  if (revenueMomPctChange != null && revenueMomPctChange > 0) {
    rendah.push({
      label: `Penjualan naik ${revenueMomPctChange}% dibanding bulan sebelumnya.`,
      detail: null,
      to: { section: "trends" },
    });
  }

  return { tinggi, sedang, rendah };
}

export interface BepHarianPasar {
  biayaPerHari: number;
  omsetBep: number;
  hariJualan: number;
  hariRugi: number;
  labaBersih: number;
  pakaiBawaan: boolean;
}

export function buildBepHarian(
  src: AnalyticsBepHarian | undefined,
): Record<string, BepHarianPasar> {
  if (!src) return {};
  const out: Record<string, BepHarianPasar> = {};
  const locs = [...new Set(src.days.map((d) => d.location))].filter((l) => l && l !== "gudang");
  for (const loc of locs) {
    const row = src.biaya.find((b) => b.lokasi === loc);
    const diatur =
      !!row && ((row.transport_per_trip ?? 0) > 0 || (row.sewa_lapak_per_tahun ?? 0) > 0);
    const bawaan = (DEFAULT_BIAYA_PASAR as Record<string, BiayaPasarRow | undefined>)[loc];
    const biayaPerHari = getHppPasarPerHari(diatur ? row : bawaan, loc);
    const hari = src.days.filter((d) => d.location === loc && Number(d.revenue) > 0);
    const omset = hari.reduce((s, d) => s + (Number(d.revenue) || 0), 0);
    const laba = hari.reduce((s, d) => s + (Number(d.profit) || 0), 0);
    const margin = omset > 0 ? laba / omset : 0;
    out[loc] = {
      biayaPerHari,
      omsetBep: margin > 0 ? biayaPerHari / margin : 0,
      hariJualan: hari.length,
      hariRugi: hari.filter((d) => Number(d.profit) < biayaPerHari).length,
      labaBersih: laba - biayaPerHari * hari.length,
      pakaiBawaan: !diatur && !!bawaan,
    };
  }
  return out;
}
