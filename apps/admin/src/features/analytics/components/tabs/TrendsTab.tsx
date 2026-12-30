import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { money } from "../../../../shared/components/charts/format";
import Tile from "../../../../shared/components/charts/Tile";
import { TREND_GRANULARITIES } from "../../constants";
import { useAnalyticsFilter, useAnalyticsTrend, usePiecesWithoutCost } from "../../hooks";
import { rangeText } from "../../periods";
import { fillBuckets } from "../../trendRows";
import { fmtNumber } from "../../utils";
import BucketChart from "../shared/BucketChart";
import CountChart from "../shared/CountChart";
import ErrorState from "../shared/ErrorState";
import LoadingState from "../shared/LoadingState";

export default function TrendsTab() {
  const { filter, granularity, setGranularity } = useAnalyticsFilter();
  const isWide = useWideScreen(TABLE_WIDTH);
  const { buckets: loaded, loading, error, refetch } = useAnalyticsTrend();
  const piecesWithoutCost = usePiecesWithoutCost();

  const buckets = fillBuckets(loaded, granularity);
  const total = (key: "revenue" | "profit" | "qty") => buckets.reduce((s, b) => s + b[key], 0);
  const [revenue, profit, qty] = [total("revenue"), total("profit"), total("qty")];
  const unknown = piecesWithoutCost(filter);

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
        <LoadingState variant="chart" />
      ) : buckets.length === 0 ? (
        <Tile label={`Laku ${rangeText(filter)}`} value="Belum ada">
          <p className="mt-1.5 text-sm">Coba pilih tanggal yang lebih panjang.</p>
        </Tile>
      ) : (
        <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-3 lg:items-start">
          <Tile
            look="lime"
            label={`Laku ${rangeText(filter)}`}
            value={money(revenue)}
            note={
              unknown >= Math.max(1, qty)
                ? "Untungnya belum ketahuan, HPP-nya belum diisi."
                : `${profit < 0 ? "Rugi" : "Untung"} ${money(Math.abs(profit))} dari ${fmtNumber(qty)} pcs${unknown > 0 ? `, ${fmtNumber(unknown)} pcs belum ada HPP-nya` : ""}`
            }
          >
            <BucketChart
              key={granularity}
              buckets={buckets}
              granularity={granularity}
              range={filter}
              piecesWithoutCost={piecesWithoutCost}
              label="Penjualan dan untung"
              height={isWide ? 280 : 200}
            />
          </Tile>
          <Tile label="Jumlah yang laku" value={`${fmtNumber(qty)} pcs`} size="small">
            <CountChart
              key={granularity}
              points={buckets.map((b) => ({ periode: b.periode, value: b.qty }))}
              granularity={granularity}
              range={filter}
              label="Jumlah yang laku"
              name="Laku"
              unit="pcs"
              height={isWide ? 220 : 130}
            />
          </Tile>
        </div>
      )}
    </div>
  );
}
