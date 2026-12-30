import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { THEME } from "@deera/shared/lib/themeColors";
import { TREND_GRANULARITIES } from "../../constants";
import { useAnalyticsFilter, useAnalyticsTrend } from "../../hooks";
import { fmtNumber, fmtPeriode, fmtRp } from "../../utils";
import { sectionTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import LoadingState from "../shared/LoadingState";
import TrendChart, { type TrendSeries } from "../shared/TrendChart";

export default function TrendsTab() {
  const { granularity, setGranularity } = useAnalyticsFilter();
  const isWide = useWideScreen(TABLE_WIDTH);
  const { buckets, loading, error, refetch } = useAnalyticsTrend();

  const data = buckets.map((b) => ({
    label: fmtPeriode(b.periode, granularity),
    revenue: b.revenue,
    profit: b.profit,
    qty: b.qty,
  }));

  const series: TrendSeries[] = [
    {
      dataKey: "revenue",
      label: "Penjualan",
      color: THEME.accent,
      yAxisId: "left",
      formatter: fmtRp,
    },
    {
      dataKey: "profit",
      label: "Keuntungan",
      color: THEME.success,
      yAxisId: "left",
      formatter: fmtRp,
    },
    {
      dataKey: "qty",
      label: "Jumlah Terjual",
      color: THEME.info,
      yAxisId: "right",
      formatter: fmtNumber,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex lg:w-fit border border-aurum-border">
        {TREND_GRANULARITIES.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setGranularity(value)}
            aria-pressed={granularity === value}
            className={`flex-1 lg:px-8 min-h-11 py-2 text-sm font-semibold transition border-r last:border-r-0 border-aurum-border ${
              granularity === value
                ? "bg-aurum-accent text-aurum-on-accent"
                : "text-aurum-text-muted hover:text-aurum-text bg-aurum-surface"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState message="Gagal memuat Tren Penjualan." onRetry={refetch} />
      ) : loading ? (
        <section>
          <h2 className={sectionTitleCls}>Penjualan · Keuntungan · Jumlah Terjual</h2>
          <LoadingState variant="chart" />
        </section>
      ) : (
        <section>
          <h2 className={sectionTitleCls}>Penjualan · Keuntungan · Jumlah Terjual</h2>
          <p className="text-sm text-aurum-text-muted -mt-1.5 mb-3">
            Grafik naik-turun penjualan dari waktu ke waktu.
          </p>
          <p className="text-sm text-aurum-text-muted mb-3">
            Klik label pada legend untuk menampilkan/menyembunyikan satu garis.
          </p>
          <TrendChart data={data} series={series} height={isWide ? 420 : 280} />
        </section>
      )}
    </div>
  );
}
