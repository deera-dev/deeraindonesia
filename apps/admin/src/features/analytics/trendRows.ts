import { bucketRange } from "./periods";
import type { ForecastSeries, TrendBucket } from "./schema";
import { addDaysTo } from "./utils";

export interface FilledBucket {
  periode: string;
  revenue: number;
  profit: number;
  qty: number;
  customer?: number;
}

const nextStart = (periode: string, granularity: string) =>
  addDaysTo(bucketRange(periode, granularity).toDate, 1);

export const isRightAfter = (before: string, periode: string, granularity: string) =>
  nextStart(before, granularity) === periode.slice(0, 10);

/**
 * The server leaves out periods without sales. A week, month or year without any is news, so it
 * comes back as zero. Days stay out: most days have no market.
 */
export function fillBuckets(buckets: TrendBucket[], granularity: string): FilledBucket[] {
  const out: FilledBucket[] = [];
  for (const b of buckets) {
    const periode = b.periode.slice(0, 10);
    let last = out.at(-1);
    while (last && granularity !== "day" && nextStart(last.periode, granularity) < periode) {
      last = { periode: nextStart(last.periode, granularity), revenue: 0, profit: 0, qty: 0 };
      out.push(last);
    }
    out.push({
      periode,
      revenue: Number(b.revenue) || 0,
      profit: Number(b.profit) || 0,
      qty: Number(b.qty) || 0,
    });
  }
  return out;
}

/** The four series of the forecast, put together per week again. */
export function forecastWeeks(series: {
  revenue: ForecastSeries;
  profit: ForecastSeries;
  qty: ForecastSeries;
  customer: ForecastSeries;
}): FilledBucket[] {
  const at = (s: ForecastSeries) =>
    new Map(s.history.map((h) => [(h.periode ?? "").slice(0, 10), Number(h.value) || 0]));
  const [profit, qty, customer] = [at(series.profit), at(series.qty), at(series.customer)];
  const weeks = [...at(series.revenue)].map(([periode, revenue]) => ({
    periode,
    revenue,
    profit: profit.get(periode) ?? 0,
    qty: qty.get(periode) ?? 0,
  }));
  return fillBuckets(weeks, "week").map((w) => ({
    ...w,
    customer: customer.get(w.periode) ?? 0,
  }));
}

/** The lowest and highest of the three ways to estimate. Null while there is too little to go on. */
export function estimateRange({
  ma,
  wma,
  es,
}: ForecastSeries): { low: number; high: number } | null {
  const known = [ma, wma, es].filter((v): v is number => v != null);
  return known.length > 0 ? { low: Math.min(...known), high: Math.max(...known) } : null;
}
