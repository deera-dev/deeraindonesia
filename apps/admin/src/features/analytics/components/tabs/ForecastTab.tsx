import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import type { ReactNode } from "react";
import { leftText, useAnalyticsForecast } from "../../hooks";
import type { ForecastSeries } from "../../schema";
import {
  addDaysTo,
  fmtDate,
  fmtNumber,
  fmtPeriode,
  fmtRp,
  fmtRpCompact,
  periodeTitle,
} from "../../utils";
import BarList from "../shared/BarList";
import { sectionPair, sectionTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import KpiCard from "../shared/KpiCard";
import Leaderboard from "../shared/Leaderboard";
import LoadingState from "../shared/LoadingState";
import TrendChart from "../shared/TrendChart";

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
        sub="riwayat penjualannya masih terlalu pendek"
        hint={hint}
      />
    );
  }
  return <KpiCard label={label} value={formatter(value)} sub={sub} hint={hint} />;
}

function ForecastSeriesSection({
  title,
  line,
  forecast,
  formatter,
  axisFormatter,
  color,
  lookbackPeriods,
}: {
  title: string;
  /** What the line shows: the weeks that already passed, not the forecast. */
  line: string;
  forecast: ForecastSeries;
  formatter: (v: number) => ReactNode;
  axisFormatter?: (v: number) => string;
  color: string;
  lookbackPeriods: number;
}) {
  const isWide = useWideScreen();
  const chartData = forecast.history.map((h) => ({
    label: fmtPeriode(h.periode, "week"),
    title: periodeTitle(h.periode, "week"),
    value: h.value,
  }));
  const weeks = Math.min(chartData.length, lookbackPeriods);

  return (
    <section>
      <h2 className={sectionTitleCls}>{title}</h2>
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-5 xl:items-center">
        <TrendChart
          data={chartData}
          series={[{ dataKey: "value", label: line, color, formatter, axisFormatter }]}
          height={isWide ? 340 : 220}
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-2.5 sm:gap-3 mt-3 xl:mt-0">
          <MethodCard
            label="Stabil"
            value={forecast.ma}
            formatter={formatter}
            sub={`rata-rata ${fmtNumber(weeks)} minggu terakhir`}
            hint="Semua minggunya dihitung sama."
          />
          <MethodCard
            label="Menyesuaikan"
            value={forecast.wma}
            formatter={formatter}
            sub="minggu terbaru lebih diutamakan"
            hint="Mirip rata-rata, tapi minggu terbaru lebih berpengaruh."
          />
          <MethodCard
            label="Tren Terbaru"
            value={forecast.es}
            formatter={formatter}
            sub="paling mengikuti perubahan terbaru"
            hint="Paling cepat ikut kalau penjualan lagi naik atau turun."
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
          <p className="text-sm font-semibold text-aurum-text">
            Perkiraan buat seminggu, dari {fmtDate(meta.nextPeriodeLabel)} sampai{" "}
            {fmtDate(addDaysTo(meta.nextPeriodeLabel, 6))}.
          </p>
        )}
        <p className="mt-1 text-sm text-aurum-text-muted">
          Dihitung dari penjualan {fmtNumber(meta.historyBucketCount)} minggu sebelumnya. Tiap titik
          di grafik satu minggu penuh, Senin sampai Minggu, dan tanggalnya hari Senin.
        </p>
      </section>

      <ForecastSeriesSection
        title="Prediksi Penjualan (Rupiah)"
        line="Penjualan tiap minggu"
        forecast={revenueForecast}
        formatter={fmtRp}
        axisFormatter={fmtRpCompact}
        color="#CAB170"
        lookbackPeriods={meta.lookbackPeriods}
      />
      <ForecastSeriesSection
        title="Prediksi Keuntungan"
        line="Keuntungan tiap minggu"
        forecast={profitForecast}
        formatter={fmtRp}
        axisFormatter={fmtRpCompact}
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
            line="Pcs terjual tiap minggu"
            forecast={salesForecast}
            formatter={fmtNumber}
            color="#5B8DEF"
            lookbackPeriods={meta.lookbackPeriods}
          />
          <ForecastSeriesSection
            title="Prediksi Jumlah Pelanggan"
            line="Pelanggan (yang ada namanya) tiap minggu"
            forecast={customerForecast}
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
            emptyMessage="Belum ada produk yang riwayat penjualannya cukup buat diprediksi."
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
            emptyMessage="Belum ada produk yang riwayat penjualannya cukup buat diprediksi."
          />
        </section>
      </div>
    </div>
  );
}
