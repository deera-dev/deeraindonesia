import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import type { ReactNode } from "react";
import { TREND_GRANULARITIES } from "../../constants";
import { leftText, useAnalyticsForecast } from "../../hooks";
import type { ForecastSeries } from "../../schema";
import { fmtDate, fmtNumber, fmtPeriode, fmtRp } from "../../utils";
import BarList from "../shared/BarList";
import { sectionPair, sectionTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import KpiCard from "../shared/KpiCard";
import Leaderboard from "../shared/Leaderboard";
import LoadingState from "../shared/LoadingState";
import TrendChart from "../shared/TrendChart";

function granularityLabel(value: string) {
  return TREND_GRANULARITIES.find((g) => g.value === value)?.label ?? value;
}

function MethodCard({
  label,
  value,
  formatter,
  sub,
  hint,
}: {
  label: string;
  value: number | null;
  formatter: (v: number) => ReactNode;
  sub: string;
  hint: string;
}) {
  if (value == null) {
    return (
      <KpiCard
        label={label}
        value="Data belum cukup"
        sub="histori masih terlalu pendek"
        hint={hint}
      />
    );
  }
  return <KpiCard label={label} value={formatter(value)} sub={sub} hint={hint} />;
}

function ForecastSeriesSection({
  title,
  note,
  forecast,
  granularity,
  formatter,
  color,
  lookbackPeriods,
}: {
  title: string;
  note?: ReactNode;
  forecast: ForecastSeries;
  granularity: string;
  formatter: (v: number) => ReactNode;
  color: string;
  lookbackPeriods: number;
}) {
  const isWide = useWideScreen();
  const chartData = forecast.history.map((h) => ({
    label: fmtPeriode(h.periode, granularity),
    value: h.value,
  }));

  return (
    <section>
      <h2 className={sectionTitleCls}>{title}</h2>
      {note && <p className="text-sm text-aurum-text-muted -mt-1.5 mb-3">{note}</p>}
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-5 xl:items-center">
        <TrendChart
          data={chartData}
          series={[{ dataKey: "value", label: title, color, formatter }]}
          height={isWide ? 340 : 220}
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-2.5 sm:gap-3 mt-3 xl:mt-0">
          <MethodCard
            label="Stabil"
            value={forecast.ma}
            formatter={formatter}
            sub={`rata-rata ${fmtNumber(lookbackPeriods)} periode terakhir`}
            hint="Rata-rata sederhana dari beberapa periode terakhir."
          />
          <MethodCard
            label="Menyesuaikan"
            value={forecast.wma}
            formatter={formatter}
            sub="periode terbaru lebih diutamakan"
            hint="Mirip rata-rata, tapi periode terbaru lebih berpengaruh."
          />
          <MethodCard
            label="Tren Terbaru"
            value={forecast.es}
            formatter={formatter}
            sub="paling mengikuti perubahan terbaru"
            hint="Prediksi yang paling cepat menyesuaikan dengan tren terbaru."
          />
        </div>
      </div>
    </section>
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
  const isWide = useWideScreen(TABLE_WIDTH);

  if (error) {
    return <ErrorState message="Gagal memuat Prediksi Penjualan." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-7 sm:space-y-8">
        <section>
          <h2 className={sectionTitleCls}>Prediksi Penjualan (Rupiah)</h2>
          <LoadingState variant="chart" />
        </section>
        <section>
          <h2 className={sectionTitleCls}>Prediksi Keuntungan</h2>
          <LoadingState variant="chart" />
        </section>
        <section>
          <h2 className={sectionTitleCls}>Sisa Stok Produk Terlaris</h2>
          <LoadingState variant="list" rows={4} />
        </section>
      </div>
    );
  }

  const demandWithForecast = productDemandForecast
    .filter((p) => p.es != null)
    .map((p) => ({ label: p.kode, value: p.es }));
  const demandWithoutForecast = productDemandForecast.filter((p) => p.es == null);

  const stockLeft = restockForecast.map((r) => ({
    kode: r.kode,
    value: `laku sekitar ${fmtNumber(r.forecastedDemandNextPeriod)} seminggu, ${leftText(Number(r.currentStock) || 0)}`,
  }));

  return (
    <div className="space-y-7 sm:space-y-8">
      <section>
        <h2 className={sectionTitleCls}>Tentang Prediksi Ini</h2>
        {meta.nextPeriodeLabel && (
          <p className="text-sm text-aurum-text-muted">
            Prediksi berlaku untuk periode berikutnya, mulai {fmtDate(meta.nextPeriodeLabel)}.
          </p>
        )}
        <details className="group mt-2">
          <summary className="cursor-pointer select-none list-none">
            <span className="inline-flex items-center gap-1.5 text-sm text-aurum-text-muted hover:text-aurum-text transition">
              <span className="inline-block transition-transform group-open:rotate-90">›</span>
              Detail Teknis
            </span>
          </summary>
          <p className="text-sm text-aurum-text-muted mt-2">
            Granularity {granularityLabel(meta.granularity)} · {fmtNumber(meta.historyBucketCount)}{" "}
            periode histori · alpha (Exponential Smoothing) {meta.alpha} · lookback (Moving Average){" "}
            {fmtNumber(meta.lookbackPeriods)} periode.
          </p>
        </details>
      </section>

      <ForecastSeriesSection
        title="Prediksi Penjualan (Rupiah)"
        forecast={revenueForecast}
        granularity={meta.granularity}
        formatter={fmtRp}
        color="#CAB170"
        lookbackPeriods={meta.lookbackPeriods}
      />
      <ForecastSeriesSection
        title="Prediksi Keuntungan"
        forecast={profitForecast}
        granularity={meta.granularity}
        formatter={fmtRp}
        color="#4C9A6A"
        lookbackPeriods={meta.lookbackPeriods}
      />

      <details className="group" open={isWide}>
        <summary className="cursor-pointer select-none list-none">
          <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
            <span className="inline-block transition-transform group-open:rotate-90">›</span>
            Prediksi Jumlah Terjual &amp; Pelanggan
          </h2>
        </summary>
        <div className="space-y-6 mt-1">
          <ForecastSeriesSection
            title="Prediksi Jumlah Terjual"
            note="Perkiraan jumlah produk yang akan terjual (pcs) per periode."
            forecast={salesForecast}
            granularity={meta.granularity}
            formatter={fmtNumber}
            color="#5B8DEF"
            lookbackPeriods={meta.lookbackPeriods}
          />
          <ForecastSeriesSection
            title="Prediksi Jumlah Pelanggan"
            note="Perkiraan jumlah pelanggan unik (bernama) per periode."
            forecast={customerForecast}
            granularity={meta.granularity}
            formatter={fmtNumber}
            color="#B565A7"
            lookbackPeriods={meta.lookbackPeriods}
          />
        </div>
      </details>

      <div className={sectionPair}>
        <details className="group" open={isWide}>
          <summary className="cursor-pointer select-none list-none">
            <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
              <span className="inline-block transition-transform group-open:rotate-90">›</span>
              Prediksi Permintaan per Produk
            </h2>
          </summary>
          <BarList
            items={demandWithForecast}
            valueFormatter={(v) => `${fmtNumber(v)} pcs`}
            emptyMessage="Belum ada produk dengan histori cukup untuk prediksi."
          />
          {demandWithoutForecast.length > 0 && (
            <p className="text-sm text-aurum-text-muted mt-3">
              Data belum cukup untuk: {demandWithoutForecast.map((p) => p.kode).join(", ")}.
            </p>
          )}
        </details>

        <section>
          <h2 className={sectionTitleCls}>Sisa Stok Produk Terlaris</h2>
          <p className="text-sm text-aurum-text-muted -mt-1.5 mb-3">
            Kalau habis ya wajar, bahannya cuma cukup buat sekali potong. Modelnya bisa dibikin lagi
            pakai bahan lain.
          </p>
          <Leaderboard
            items={stockLeft}
            valueFormatter={(v) => v}
            emptyMessage="Belum ada produk dengan histori cukup untuk prediksi."
          />
        </section>
      </div>
    </div>
  );
}
