import { useState } from "react";
import { changeText, money } from "../../../../shared/components/charts/format";
import Tile from "../../../../shared/components/charts/Tile";
import {
  useAnalyticsFilter,
  useAnalyticsMarketDetail,
  useMarketsBefore,
  usePiecesWithoutCost,
} from "../../hooks";
import type { Range } from "../../periods";
import { fillBuckets } from "../../trendRows";
import { fmtNumber } from "../../utils";
import BucketChart from "../shared/BucketChart";
import CodeDetail from "../shared/CodeDetail";
import ErrorState from "../shared/ErrorState";
import KpiCard from "../shared/KpiCard";
import Leaderboard, { type MetricValue } from "../shared/Leaderboard";
import LoadingState from "../shared/LoadingState";

const fmtQtyPcs = (v: MetricValue) => `${fmtNumber(v)} pcs`;

export default function MarketDetailPanel({ market }: { market: string }) {
  const { filter } = useAnalyticsFilter();
  const { revenue, profit, qty, customer, produkTerlaris, trend, loading, error, refetch } =
    useAnalyticsMarketDetail(market);
  const before = useMarketsBefore()[market];
  const countAt = usePiecesWithoutCost();
  const piecesWithoutCost = (range: Range) => countAt(range, market);
  const [kode, setKode] = useState<string | null>(null);

  if (error) {
    return <ErrorState message="Gagal memuat rincian pasar ini." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <LoadingState variant="kpi" />
        <LoadingState variant="chart" />
      </div>
    );
  }

  const unknown = piecesWithoutCost(filter);
  const buckets = fillBuckets(trend.buckets, trend.granularity);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <KpiCard
          label="Laku"
          value={money(revenue)}
          sub={changeText(revenue, before?.revenue) ?? undefined}
        />
        <KpiCard
          label={profit < 0 ? "Rugi" : "Untung"}
          value={unknown >= Math.max(1, qty) ? "Belum ketahuan" : money(Math.abs(profit))}
          sub={
            unknown > 0
              ? `${fmtNumber(unknown)} pcs belum ada HPP-nya`
              : (changeText(profit, before?.profit) ?? undefined)
          }
        />
        <KpiCard
          label="Jumlah"
          value={`${fmtNumber(qty)} pcs`}
          sub={changeText(qty, before?.qty) ?? undefined}
        />
        <KpiCard
          label="Pelanggan"
          value={fmtNumber(customer)}
          sub={changeText(customer, before?.customer) ?? undefined}
        />
      </div>

      <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-4 lg:items-start">
        <Tile label={trend.granularity === "day" ? "Laku per hari" : "Laku dari waktu ke waktu"}>
          {buckets.length === 0 ? (
            <p className="py-5 text-center text-sm">Belum ada yang laku di sini.</p>
          ) : (
            <BucketChart
              buckets={buckets}
              granularity={trend.granularity}
              range={filter}
              piecesWithoutCost={piecesWithoutCost}
              label="Penjualan dan untung di pasar ini"
              look="card"
              height={180}
            />
          )}
        </Tile>
        <div>
          <h3 className="text-base font-bold text-aurum-text mb-2">Kode paling laku</h3>
          <Leaderboard
            items={produkTerlaris}
            bars
            onPick={setKode}
            valueFormatter={fmtQtyPcs}
            emptyMessage="Belum ada yang laku di sini di rentang tanggal ini."
          />
        </div>
      </div>
      <CodeDetail kode={kode} market={market} onClose={() => setKode(null)} />
    </div>
  );
}
