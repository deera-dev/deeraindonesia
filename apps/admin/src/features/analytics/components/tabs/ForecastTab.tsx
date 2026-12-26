import type { ReactNode } from "react";
import { FORECAST_RESTOCK_HORIZON_PERIODS_DEFAULT, TREND_GRANULARITIES } from "../../constants";
import { useAnalyticsForecast } from "../../hooks";
import type { ForecastSeries } from "../../schema";
import { fmtDate, fmtNumber, fmtPeriode, fmtRp } from "../../utils";
import BarList from "../shared/BarList";
import { sectionTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import KpiCard from "../shared/KpiCard";
import LoadingState from "../shared/LoadingState";
import TrendChart from "../shared/TrendChart";

function granularityLabel(value: string) {
  return TREND_GRANULARITIES.find((g) => g.value === value)?.label ?? value;
}

function SectionDescription({ children }: { children: ReactNode }) {
  return <p className="text-xs text-aurum-text-muted -mt-1.5 mb-3">{children}</p>;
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
  description,
  note,
  forecast,
  granularity,
  formatter,
  color,
  lookbackPeriods,
}: {
  title: string;
  description?: ReactNode;
  note?: ReactNode;
  forecast: ForecastSeries;
  granularity: string;
  formatter: (v: number) => ReactNode;
  color: string;
  lookbackPeriods: number;
}) {
  const chartData = forecast.history.map((h) => ({
    label: fmtPeriode(h.periode, granularity),
    value: h.value,
  }));

  return (
    <section>
      <h2 className={sectionTitleCls}>{title}</h2>
      {description && <SectionDescription>{description}</SectionDescription>}
      {note && <p className="text-xs text-aurum-text-muted -mt-1.5 mb-3">{note}</p>}
      <TrendChart
        data={chartData}
        series={[{ dataKey: "value", label: title, color, formatter }]}
        height={220}
      />
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3 mt-3">
        <MethodCard
          label="Perkiraan Stabil"
          value={forecast.ma}
          formatter={formatter}
          sub={`rata-rata ${fmtNumber(lookbackPeriods)} periode terakhir`}
          hint="Rata-rata sederhana dari beberapa periode terakhir."
        />
        <MethodCard
          label="Perkiraan Menyesuaikan"
          value={forecast.wma}
          formatter={formatter}
          sub="periode terbaru lebih diutamakan"
          hint="Mirip rata-rata, tapi periode terbaru lebih berpengaruh."
        />
        <MethodCard
          label="Perkiraan Tren Terbaru"
          value={forecast.es}
          formatter={formatter}
          sub="paling mengikuti perubahan terbaru"
          hint="Prediksi yang paling cepat menyesuaikan dengan tren terbaru."
        />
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
          <h2 className={sectionTitleCls}>Saran Restock Berdasarkan Prediksi</h2>
          <LoadingState variant="list" rows={4} />
        </section>
      </div>
    );
  }

  const demandWithForecast = productDemandForecast
    .filter((p) => p.es != null)
    .map((p) => ({ label: `${p.kode} — ${p.nama}`, value: p.es }));
  const demandWithoutForecast = productDemandForecast.filter((p) => p.es == null);

  const restockBars = restockForecast.map((r) => ({
    label: `${r.kode} — permintaan ${fmtNumber(r.forecastedDemandNextPeriod)} pcs · stok ${fmtNumber(r.currentStock)} pcs`,
    value: r.suggestedOrderQty,
  }));

  return (
    <div className="space-y-7 sm:space-y-8">
      <section>
        <h2 className={sectionTitleCls}>Tentang Prediksi Ini</h2>
        <SectionDescription>
          Perkiraan penjualan ke depan berdasarkan histori transaksi, bukan tebakan — dihitung pakai
          rumus matematika sederhana, bukan AI.
        </SectionDescription>
        {meta.nextPeriodeLabel && (
          <p className="text-xs text-aurum-text-muted">
            Prediksi berlaku untuk periode berikutnya, mulai {fmtDate(meta.nextPeriodeLabel)}.
          </p>
        )}
        <details className="group mt-2">
          <summary className="cursor-pointer select-none list-none">
            <span className="inline-flex items-center gap-1.5 text-xs text-aurum-text-muted hover:text-aurum-text transition">
              <span className="inline-block transition-transform group-open:rotate-90">›</span>
              Detail Teknis
            </span>
          </summary>
          <p className="text-xs text-aurum-text-muted mt-2">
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

      <details className="group">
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

      <details className="group">
        <summary className="cursor-pointer select-none list-none">
          <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
            <span className="inline-block transition-transform group-open:rotate-90">›</span>
            Prediksi Permintaan per Produk
          </h2>
        </summary>
        <SectionDescription>
          5 produk teratas — memakai perkiraan yang paling mengikuti tren terbaru. Urutan mengikuti
          kode produk, bukan ranking permintaan.
        </SectionDescription>
        <BarList
          items={demandWithForecast}
          valueFormatter={(v) => `${fmtNumber(v)} pcs`}
          emptyMessage="Belum ada produk dengan histori cukup untuk prediksi."
        />
        {demandWithoutForecast.length > 0 && (
          <p className="text-xs text-aurum-text-muted mt-3">
            Data belum cukup untuk: {demandWithoutForecast.map((p) => p.kode).join(", ")}.
          </p>
        )}
      </details>

      <section>
        <h2 className={sectionTitleCls}>Saran Restock Berdasarkan Prediksi</h2>
        <SectionDescription>
          Perkiraan kebutuhan order untuk {fmtNumber(FORECAST_RESTOCK_HORIZON_PERIODS_DEFAULT)}{" "}
          periode ke depan, dari kecepatan jual aktual + stok saat ini — bukan dari Buku Potongan.
          Hanya produk dengan histori cukup yang tampil di sini.
        </SectionDescription>
        <BarList
          items={restockBars}
          valueFormatter={(v) => `${fmtNumber(v)} pcs disarankan`}
          emptyMessage="Tidak ada saran restock saat ini."
        />
      </section>
    </div>
  );
}
