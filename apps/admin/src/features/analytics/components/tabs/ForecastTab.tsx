import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { type ReactNode, useState } from "react";
import {
  countRange,
  inUnit,
  money,
  moneyRange,
  moneyUnit,
} from "../../../../shared/components/charts/format";
import type { DetailFact } from "../../../../shared/components/charts/PressDetail";
import Tile from "../../../../shared/components/charts/Tile";
import { leftText, useAnalyticsForecast, usePiecesWithoutCost } from "../../hooks";
import { bucketName, bucketRange, rangeText, weekName } from "../../periods";
import type { ForecastSeries } from "../../schema";
import { estimateRange, forecastWeeks } from "../../trendRows";
import { fmtNumber } from "../../utils";
import BucketChart, { type Estimate } from "../shared/BucketChart";
import CodeDetail from "../shared/CodeDetail";
import CountChart from "../shared/CountChart";
import { sectionPair, sectionTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import Leaderboard from "../shared/Leaderboard";
import LoadingState from "../shared/LoadingState";

const WEEKS_SHOWN = 11;
const TOO_LITTLE = "Data belum cukup";
const howFrom = (weeks: number) =>
  `Hitungannya dari ${fmtNumber(weeks)} minggu yang udah penuh, Senin sampai Minggu. Tiga cara itu biasanya beda tipis, makanya yang ditulis dari yang terkecil sampai terbesar.`;

function waysToEstimate({ ma, wma, es }: ForecastSeries, format: (v: number) => string) {
  const ways: [string, number | null][] = [
    ["Rata-rata biasa", ma],
    ["Lebih lihat minggu terbaru", wma],
    ["Paling ikut perubahan", es],
  ];
  return ways.flatMap(([label, v]): DetailFact[] =>
    v == null ? [] : [{ label, value: format(v) }],
  );
}

function Fold({ title, open, children }: { title: string; open: boolean; children: ReactNode }) {
  return (
    <details className="group" open={open}>
      <summary className="cursor-pointer select-none list-none">
        <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
          <span className="inline-block transition-transform group-open:rotate-90">›</span>
          {title}
        </h2>
      </summary>
      {children}
    </details>
  );
}

export default function ForecastTab() {
  const {
    meta,
    revenueForecast,
    profitForecast,
    salesForecast,
    customerForecast,
    productDemandForecast,
    restockForecast,
    loading,
    error,
    refetch,
  } = useAnalyticsForecast();
  const piecesWithoutCost = usePiecesWithoutCost();
  const isWide = useWideScreen(TABLE_WIDTH);
  const [kode, setKode] = useState<string | null>(null);

  if (error) {
    return <ErrorState message="Gagal memuat Prediksi Penjualan." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <LoadingState variant="chart" />
        <LoadingState variant="kpi" />
      </div>
    );
  }

  const weeks = forecastWeeks({
    revenue: revenueForecast,
    profit: profitForecast,
    qty: salesForecast,
    customer: customerForecast,
  });
  const shown = weeks.slice(-WEEKS_SHOWN);
  const last = weeks.at(-1);
  const weekRange = {
    fromDate: weeks[0]?.periode ?? "",
    toDate: last ? bucketRange(last.periode, "week").toDate : "",
  };
  const next = meta.nextPeriodeLabel?.slice(0, 10) ?? null;
  const week = next ? weekName(next) : "Minggu berikutnya";
  const nextTick = next ? bucketName(next, "week") : { tick: "", title: week };

  const sales = estimateRange(revenueForecast);
  const profit = estimateRange(profitForecast);
  const pieces = estimateRange(salesForecast);
  const customers = estimateRange(customerForecast);

  const unit = moneyUnit([...shown.map((w) => w.revenue), sales?.high ?? 0]);
  const estimate: Estimate | null = sales && {
    value: (sales.low + sales.high) / 2,
    text: inUnit((sales.low + sales.high) / 2, unit),
    tick: nextTick.tick,
    under: nextTick.under,
    title: next && !/\d/.test(week) ? `${week}, ${rangeText(bucketRange(next, "week"))}` : week,
    facts: waysToEstimate(revenueForecast, money),
    note: howFrom(meta.historyBucketCount),
  };
  const countEstimate = (range: { low: number; high: number } | null, name: string) =>
    range && {
      key: "estimate",
      tick: nextTick.tick,
      under: nextTick.under,
      title: `${week}, kira-kira ${countRange(range.low, range.high)} ${name}`,
      total: (range.low + range.high) / 2,
      text: fmtNumber((range.low + range.high) / 2),
      isOpen: true,
    };

  const against = (now: number | undefined, usual: number | null) =>
    [
      now !== undefined && last && `${weekName(last.periode)} ${money(now)}`,
      usual != null && `biasanya ${money(usual)}`,
    ]
      .filter(Boolean)
      .join(", ");
  const unknown = weeks.length > 0 ? piecesWithoutCost(weekRange) : 0;
  const isProfitKnown = unknown === 0 || unknown < weeks.reduce((s, w) => s + w.qty, 0);
  const kept =
    isProfitKnown && revenueForecast.ma && profitForecast.ma != null && revenueForecast.ma > 0
      ? Math.round((profitForecast.ma / revenueForecast.ma) * 100)
      : null;

  const demand = productDemandForecast
    .filter((p) => p.es != null)
    .map((p) => ({ kode: p.kode, value: p.es }));
  const demandUnknown = productDemandForecast.filter((p) => p.es == null);
  const stockLeft = restockForecast.map((r) => ({
    kode: r.kode,
    value: `laku sekitar ${fmtNumber(r.forecastedDemandNextPeriod)} seminggu, ${leftText(Number(r.currentStock) || 0)}`,
  }));

  return (
    <div className="space-y-7 sm:space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3 items-start">
        <Tile
          look="lime"
          label={`${week} kira-kira laku`}
          value={sales ? moneyRange(sales.low, sales.high) : TOO_LITTLE}
          note={
            sales
              ? against(last?.revenue, revenueForecast.ma)
              : "Perlu minimal 2 minggu jualan yang udah penuh."
          }
        >
          {shown.length > 0 && (
            <BucketChart
              buckets={shown}
              granularity="week"
              range={weekRange}
              piecesWithoutCost={piecesWithoutCost}
              label="Penjualan dan untung per minggu"
              height={isWide ? 260 : 190}
              estimate={estimate}
            />
          )}
        </Tile>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          <Tile
            look="lilac"
            label={`${week} kira-kira ${profit && profit.high < 0 ? "rugi" : "untung"}`}
            value={
              !isProfitKnown
                ? "Belum ketahuan"
                : !profit
                  ? TOO_LITTLE
                  : profit.high < 0
                    ? moneyRange(-profit.high, -profit.low)
                    : moneyRange(profit.low, profit.high)
            }
            size="small"
            note={isProfitKnown && profit && against(last?.profit, profitForecast.ma)}
          />
          {kept !== null && (
            <Tile
              label="Tiap laku Rp 100 ribu"
              value={kept < 0 ? `rugi Rp ${-kept} ribu` : `untung Rp ${kept} ribu`}
              size="small"
              note="Rata-rata minggu-minggu terakhir."
            />
          )}
          {unknown > 0 && (
            <p className="px-1 text-sm text-aurum-text-muted">
              {fmtNumber(unknown)} pcs yang laku belum ada HPP-nya, jadi untungnya{" "}
              {isProfitKnown ? "kehitung kegedean" : "belum bisa dihitung"}.
            </p>
          )}
        </div>
      </div>

      <Fold title="Jumlah dan Pelanggan per Minggu" open={isWide}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
          <Tile
            label={`${week} kira-kira laku`}
            value={pieces ? `${countRange(pieces.low, pieces.high)} pcs` : TOO_LITTLE}
            size="small"
            note={last && `${weekName(last.periode)} ${fmtNumber(last.qty)} pcs`}
          >
            {shown.length > 0 && (
              <CountChart
                points={shown.map((w) => ({ periode: w.periode, value: w.qty }))}
                granularity="week"
                range={weekRange}
                label="Jumlah yang laku per minggu"
                name="Laku"
                unit="pcs"
                estimate={countEstimate(pieces, "pcs")}
              />
            )}
          </Tile>
          <Tile
            label={`${week} kira-kira yang beli`}
            value={
              customers ? `${countRange(customers.low, customers.high)} pelanggan` : TOO_LITTLE
            }
            size="small"
            note={
              last &&
              `${weekName(last.periode)} ${fmtNumber(last.customer)} pelanggan, yang namanya dicatat`
            }
          >
            {shown.length > 0 && (
              <CountChart
                points={shown.map((w) => ({ periode: w.periode, value: w.customer ?? 0 }))}
                granularity="week"
                range={weekRange}
                label="Pelanggan per minggu"
                name="Yang beli"
                unit="pelanggan"
                estimate={countEstimate(customers, "pelanggan")}
              />
            )}
          </Tile>
        </div>
      </Fold>

      <div className={sectionPair}>
        <Fold title={`Kode yang Bakal Laku ${week}`} open={isWide}>
          <Leaderboard
            items={demand}
            bars
            onPick={setKode}
            valueFormatter={(v) => `kira-kira ${fmtNumber(v)} pcs`}
            emptyMessage="Belum ada kode yang riwayat penjualannya cukup buat dikira-kira."
          />
          {demandUnknown.length > 0 && (
            <p className="text-sm text-aurum-text-muted mt-3">
              Data belum cukup untuk: {demandUnknown.map((p) => p.kode).join(", ")}.
            </p>
          )}
        </Fold>

        <section>
          <h2 className={sectionTitleCls}>Sisa Stok Produk Terlaris</h2>
          <p className="text-sm text-aurum-text-muted -mt-1.5 mb-3">
            Kalau habis ya wajar, bahannya cuma cukup buat sekali potong. Modelnya bisa dibikin lagi
            pakai bahan lain.
          </p>
          <Leaderboard
            items={stockLeft}
            onPick={setKode}
            valueFormatter={(v) => v}
            emptyMessage="Belum ada kode yang riwayat penjualannya cukup buat dikira-kira."
          />
        </section>
      </div>
      <CodeDetail kode={kode} onClose={() => setKode(null)} />
    </div>
  );
}
