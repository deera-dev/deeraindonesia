import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { THEME } from "@deera/shared/lib/themeColors";
import { useAnalyticsMarketDetail } from "../../hooks";
import { fmtNumber, fmtPeriode, fmtRp, fmtRpCompact, fmtRpShort, periodeTitle } from "../../utils";
import { statLabelCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import Leaderboard, { type MetricValue } from "../shared/Leaderboard";
import LoadingState from "../shared/LoadingState";
import TrendChart, { type TrendSeries } from "../shared/TrendChart";

const fmtQtyPcs = (v: MetricValue) => `${fmtNumber(v)} pcs`;

export default function MarketDetailPanel({ market }: { market: string }) {
  const { revenue, profit, qty, customer, produkTerlaris, trend, loading, error, refetch } =
    useAnalyticsMarketDetail(market);
  const isWide = useWideScreen(TABLE_WIDTH);

  if (error) {
    return <ErrorState message="Gagal memuat detail cabang." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <LoadingState variant="kpi" />
        <LoadingState variant="list" rows={2} />
        <LoadingState variant="chart" />
      </div>
    );
  }

  const trendData = trend.buckets.map((b) => ({
    label: fmtPeriode(b.periode, trend.granularity),
    title: periodeTitle(b.periode, trend.granularity),
    revenue: b.revenue,
  }));
  const trendSeries: TrendSeries[] = [
    {
      dataKey: "revenue",
      label: "Penjualan",
      color: THEME.accent,
      formatter: fmtRp,
      axisFormatter: fmtRpCompact,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-center">
        <div className="min-w-0">
          <p className={statLabelCls}>Penjualan</p>
          <p className="text-sm font-semibold text-aurum-text mt-1 break-words">
            {fmtRpShort(revenue)}
          </p>
        </div>
        <div className="min-w-0">
          <p className={statLabelCls}>Keuntungan</p>
          <p className="text-sm font-bold text-aurum-accent mt-1 break-words">
            {fmtRpShort(profit)}
          </p>
        </div>
        <div className="min-w-0">
          <p className={statLabelCls}>Jumlah Terjual</p>
          <p className="text-sm font-semibold text-aurum-text mt-1 break-words">{fmtNumber(qty)}</p>
        </div>
        <div className="min-w-0">
          <p className={statLabelCls}>Jumlah Pelanggan</p>
          <p className="text-sm font-semibold text-aurum-text mt-1 break-words">
            {fmtNumber(customer)}
          </p>
        </div>
      </div>

      <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-6">
        <div>
          <h3 className="text-sm font-semibold text-aurum-text mb-2">Produk Terlaris</h3>
          <Leaderboard
            items={produkTerlaris}
            valueFormatter={fmtQtyPcs}
            emptyMessage="Belum ada penjualan di cabang ini di rentang tanggal yang dipilih."
          />
        </div>

        <div>
          <h3 className="text-sm font-semibold text-aurum-text mb-2">Tren Penjualan</h3>
          <TrendChart data={trendData} series={trendSeries} height={isWide ? 320 : 200} />
        </div>
      </div>
    </div>
  );
}
