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
  FORECAST_MIN_WEEKS,
} from "./constants";
import type {
  AnalyticsAdvanced,
  AnalyticsBepHarian,
  AnalyticsForecast,
  AnalyticsOverview,
  BusinessHealthItem,
  ForecastHistoryPoint,
  OpportunityItem,
  RiskItem,
} from "./schema";
import type { CodeFacts, LossItem } from "./stockSchema";

export function fmtRp(n: number | string | null | undefined): string {
  return `Rp ${Math.round(Number(n) || 0).toLocaleString("id-ID")}`;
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

export function addDaysTo(date: string, days: number): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00`);
  d.setDate(d.getDate() + days);
  return localDateStr(d);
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

/**
 * The Monday to Sunday weeks of a period, at least FORECAST_MIN_WEEKS. A week that is still
 * running looks like a drop, so it never counts.
 */
export function fullWeeks(
  { fromDate, toDate }: { fromDate: string; toDate: string },
  today: Date = new Date(),
): { fromDate: string; toDate: string } {
  const sinceMonday = (d: Date) => (d.getDay() + 6) % 7;
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const end = new Date(
    `${toDate < localDateStr(yesterday) ? toDate : localDateStr(yesterday)}T00:00:00`,
  );
  end.setDate(end.getDate() - ((sinceMonday(end) + 1) % 7));
  const start = new Date(`${fromDate}T00:00:00`);
  start.setDate(start.getDate() - sinceMonday(start));
  const latestStart = new Date(end);
  latestStart.setDate(latestStart.getDate() - (FORECAST_MIN_WEEKS * 7 - 1));
  return {
    fromDate: localDateStr(start < latestStart ? start : latestStart),
    toDate: localDateStr(end),
  };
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
  idleCount,
  slowCount,
}: {
  momPctChange: number | null | undefined;
  overallMarginPct: number;
  returnRate: number;
  idleCount: number;
  slowCount: number;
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
  if (idleCount > 0) {
    items.push({
      status: "yellow",
      label: "Lama Nggak Laku",
      detail: `${idleCount} kode, 30 hari lebih nggak ada yang beli`,
    });
  }
  if (slowCount > 0) {
    items.push({
      status: "yellow",
      label: "Stok Berlebih",
      detail: `${slowCount} kode lakunya pelan, sisanya cukup buat setengah tahun lebih`,
    });
  }
  return items;
}

/** Best sellers that are nearly gone: the model can be made again, the code can't. */
export function buildBiggestOpportunity(
  toRemake: CodeFacts[],
  limit: number = EXECUTIVE_OPPORTUNITY_LIMIT,
): OpportunityItem[] {
  return toRemake.slice(0, limit).map((f) => ({
    kode: f.kode,
    detail: `Laku ${fmtNumber(f.sold90)} pcs dalam 90 hari, ${f.left > 0 ? `sisa ${fmtNumber(f.left)}` : "udah habis"}. Modelnya bisa dibikin lagi pakai bahan lain.`,
  }));
}

export function buildBiggestRisk(
  { idle, atLoss }: { idle: CodeFacts[]; atLoss: LossItem[] },
  limit: number = EXECUTIVE_RISK_LIMIT,
): RiskItem[] {
  const fromLoss: RiskItem[] = atLoss.map((l) => ({
    kode: l.kode,
    category: "Kejual Rugi",
    detail: `Jual rata-rata ${fmtRp(l.price)}, modal ${fmtRp(l.cost)}`,
  }));
  const fromIdle: RiskItem[] = [...idle]
    .sort((a, b) => b.left - a.left)
    .map((f) => ({
      kode: f.kode,
      category: "Lama Nggak Laku",
      detail: `${f.idleDays === null ? "Belum pernah laku" : `${f.idleDays} hari nggak laku`}, sisa ${fmtNumber(f.left)} pcs`,
    }));
  return [...fromLoss, ...fromIdle].slice(0, limit);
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
  idleCount,
  forecast,
}: {
  overview: {
    quickInsight: Pick<AnalyticsOverview["quickInsight"], "pasarTerbaik" | "produkTerlaris">;
  };
  advanced: {
    periodComparison: Pick<AnalyticsAdvanced["periodComparison"], "mom">;
    kpi: Pick<AnalyticsAdvanced["kpi"], "overallMarginPct" | "returnRate" | "returnRevenueImpact">;
    revenueConcentration: Pick<AnalyticsAdvanced["revenueConcentration"], "top5Pct">;
    newVsReturning: Pick<AnalyticsAdvanced["newVsReturning"], "newRevenue" | "returningRevenue">;
  };
  idleCount: number;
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

  if (idleCount > 0) {
    insights.push(`Ada ${idleCount} kode yang udah 30 hari lebih nggak laku.`);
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
      revenueTrend === "stabil"
        ? "Perkiraan penjualan minggu berikutnya sama kayak minggu penuh terakhir."
        : `Perkiraan penjualan minggu berikutnya ${revenueTrend === "naik" ? "lebih tinggi" : "lebih rendah"} dari minggu penuh terakhir.`,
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

const firstCodes = (items: { kode: string }[]) =>
  `${items
    .slice(0, 3)
    .map((i) => i.kode)
    .join(", ")}${items.length > 3 ? ", dan lainnya" : ""}`;

export function buildRecommendations({
  marketConcentration,
  atLoss,
  piledUp,
  toRemake,
}: {
  marketConcentration: AnalyticsAdvanced["marketConcentration"];
  atLoss: LossItem[];
  /** Codes with plenty left that sell slowly or not at all. */
  piledUp: CodeFacts[];
  toRemake: CodeFacts[];
}): string[] {
  const recs: string[] = [];

  if (toRemake.length > 0) {
    recs.push(
      `Model laris yang mau habis, bisa dibikin lagi pakai bahan lain: ${firstCodes(toRemake)}.`,
    );
  }

  if (piledUp.length > 0) {
    recs.push(
      `Model ini jangan dibikin ulang dulu, lakunya pelan: ${firstCodes([...piledUp].sort((a, b) => b.left - a.left))}.`,
    );
  }

  if (atLoss.length > 0) {
    recs.push(`Cek lagi harga jual atau HPP kode yang kejual rugi: ${firstCodes(atLoss)}.`);
  }

  const top = [...marketConcentration].sort((a, b) => b.value - a.value)[0];
  if (top) {
    recs.push(
      `Fokuskan promosi di cabang ${(LOCATION_LABELS as Record<string, string>)[top.location] ?? top.location} (kontribusi penjualan tertinggi, ${fmtPct1(top.pct)}).`,
    );
  }

  return recs;
}

export interface BepHarianPasar {
  biayaPerHari: number;
  omsetBep: number;
  hariJualan: number;
  hariRugi: number;
  labaBersih: number;
  pakaiBawaan: boolean;
  /** Profit of every market day after that day's costs, oldest first. */
  harian: { tanggal: string; omset: number; laba: number; bersih: number }[];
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
      harian: hari
        .map((d) => ({
          tanggal: d.tanggal,
          omset: Number(d.revenue) || 0,
          laba: Number(d.profit) || 0,
          bersih: (Number(d.profit) || 0) - biayaPerHari,
        }))
        .sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
    };
  }
  return out;
}
