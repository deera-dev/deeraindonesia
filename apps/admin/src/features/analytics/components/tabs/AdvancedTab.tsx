import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { type ReactNode, useState } from "react";
import SplitBar from "../../../../shared/components/charts/SplitBar";
import { FOCUS } from "../../constants";
import { useAnalyticsAdvanced, useAnalyticsFilter, usePiecesWithoutCost } from "../../hooks";
import type { PeriodComparisonEntry } from "../../schema";
import { fmtDecimal, fmtNumber, fmtPercent, fmtRp, fmtRpShort } from "../../utils";
import CodeDetail from "../shared/CodeDetail";
import { boards2, sectionPair, sectionTitleCls, subTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import KpiCard from "../shared/KpiCard";
import Leaderboard, { type MetricValue } from "../shared/Leaderboard";
import LoadingState from "../shared/LoadingState";
import TimeColumns from "./TimeColumns";

function fmtSignedPct(v: MetricValue) {
  const n = Number(v) || 0;
  return `${n > 0 ? "+" : ""}${n}%`;
}

function fmtPct1(v: MetricValue) {
  return `${v}%`;
}

function InnerLabel({ children }: { children: ReactNode }) {
  return <h4 className="text-sm font-semibold text-aurum-text mb-2">{children}</h4>;
}

function AccordionHeader({ children }: { children: ReactNode }) {
  return (
    <summary className="cursor-pointer select-none list-none">
      <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
        <span className="inline-block transition-transform group-open:rotate-90">›</span>
        {children}
      </h2>
    </summary>
  );
}

function PeriodComparisonCard({
  label,
  comparison,
  insufficientSub,
}: {
  label: string;
  comparison: PeriodComparisonEntry | null;
  insufficientSub: string;
}) {
  if (!comparison) {
    return <KpiCard label={label} value="Data belum cukup" sub={insufficientSub} />;
  }
  return (
    <KpiCard
      label={label}
      value={fmtSignedPct(comparison.pctChange ?? 0)}
      sub={`${fmtRpShort(comparison.previousRevenue)} → ${fmtRpShort(comparison.currentRevenue)}`}
      warn={comparison.pctChange != null && comparison.pctChange < 0}
      accent={comparison.pctChange != null && comparison.pctChange >= 0}
    />
  );
}

const MARKET_COLOR: Record<string, "sky" | "peach"> = { cideng: "sky", tegalgubug: "peach" };

export default function AdvancedTab({ focus }: { focus?: string } = {}) {
  const {
    kpi,
    growth,
    contribution,
    productMix,
    pareto,
    newVsReturning,
    weekdayPerformance,
    hourlyPerformance,
    periodComparison,
    abcClassification,
    revenueConcentration,
    customerConcentration,
    marketConcentration,
    marginRisk,
    salesDistribution,
    loading,
    error,
    refetch,
  } = useAnalyticsAdvanced();
  const isWide = useWideScreen(TABLE_WIDTH);
  const { filter } = useAnalyticsFilter();
  const unknown = usePiecesWithoutCost()(filter);
  const [kode, setKode] = useState<string | null>(null);

  if (error) {
    return <ErrorState message="Gagal memuat Analisis Lanjutan." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-7 sm:space-y-8">
        <section>
          <h2 className={sectionTitleCls}>Angka Penting</h2>
          <LoadingState variant="kpi" />
        </section>
        <section>
          <h2 className={sectionTitleCls}>Produk Naik &amp; Turun</h2>
          <LoadingState variant="list" rows={4} />
        </section>
        <section>
          <h2 className={sectionTitleCls}>Waktu Penjualan</h2>
          <LoadingState variant="list" rows={4} />
        </section>
      </div>
    );
  }

  const topGrowthItems = growth.topGrowth.map((g) => ({ ...g, value: g.growthPct }));
  const topDecliningItems = growth.topDeclining.map((g) => ({ ...g, value: g.growthPct }));
  const paretoItems = pareto.items.map((p) => ({ ...p, value: p.cumulativePct }));
  const marketParts = marketConcentration.map((m) => ({
    color: MARKET_COLOR[m.location] ?? ("quiet" as const),
    label: getMarketLabel(m.location),
    size: m.pct,
    value: fmtPct1(m.pct),
    sub: fmtRpShort(m.value),
  }));
  const negativeMarginItems = marginRisk.negativeMarginProducts.map((m) => ({
    kode: m.kode,
    value: m.marginPct,
  }));
  const lowMarginItems = marginRisk.lowMarginProducts.map((m) => ({
    kode: m.kode,
    value: m.marginPct,
  }));

  return (
    <div className="space-y-7 sm:space-y-8">
      <section>
        <h2 className={sectionTitleCls}>Angka Penting</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
          <KpiCard
            label="Tingkat Retur"
            value={fmtPercent(kpi.returnRate)}
            sub={`${fmtRpShort(kpi.returnRevenueImpact)} penjualan hilang`}
            hint="Persentase transaksi yang dikembalikan (retur) pelanggan."
            warn={kpi.returnRate > 0}
          />
          <KpiCard
            label="% Untung Total"
            value={fmtPercent(kpi.overallMarginPct)}
            hint="Rata-rata persentase keuntungan dari seluruh penjualan."
            accent
          />
          <KpiCard
            label="Barang/Transaksi"
            value={`${fmtDecimal(kpi.avgBasketSize)} pcs`}
            sub="per transaksi"
          />
          <KpiCard
            label="Model/Transaksi"
            value={fmtDecimal(kpi.avgItemPerTransaksi)}
            sub="kode produk berbeda"
          />
        </div>
        {unknown > 0 && (
          <p className="text-sm text-aurum-text-muted mt-3">
            {fmtNumber(unknown)} pcs yang laku belum ada HPP-nya, jadi untung di halaman ini
            kehitung kegedean.
          </p>
        )}
      </section>

      <div className={sectionPair}>
        <details className="group xl:order-1" open={isWide}>
          <AccordionHeader>Perbandingan Periode</AccordionHeader>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
            <PeriodComparisonCard
              label="Minggu ke Minggu"
              comparison={periodComparison.wow}
              insufficientSub="perlu 2 minggu penuh riwayat"
            />
            <PeriodComparisonCard
              label="Bulan ke Bulan"
              comparison={periodComparison.mom}
              insufficientSub="perlu 2 bulan penuh riwayat"
            />
            <PeriodComparisonCard
              label="Tahun ke Tahun"
              comparison={periodComparison.yoy}
              insufficientSub="perlu 2 tahun penuh riwayat"
            />
          </div>
        </details>

        <details className="group xl:order-3" open={isWide}>
          <AccordionHeader>Produk Naik &amp; Turun</AccordionHeader>
          <div className={boards2}>
            <div>
              <InnerLabel>Produk Meningkat</InnerLabel>
              <Leaderboard
                items={topGrowthItems}
                onPick={setKode}
                valueFormatter={fmtSignedPct}
                valueClassName={() => "text-emerald-600 dark:text-emerald-400"}
                emptyMessage="Belum ada produk dengan data periode sebelumnya untuk dibandingkan."
              />
            </div>
            <div>
              <InnerLabel>Produk Menurun</InnerLabel>
              <Leaderboard
                items={topDecliningItems}
                onPick={setKode}
                valueFormatter={fmtSignedPct}
                valueClassName={() => "text-red-600 dark:text-red-400"}
                emptyMessage="Belum ada produk dengan data periode sebelumnya untuk dibandingkan."
              />
            </div>
          </div>
        </details>

        <details className="group xl:order-5 xl:col-span-2" open={isWide}>
          <AccordionHeader>Kontribusi Penjualan</AccordionHeader>

          <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-4 lg:gap-x-5 lg:gap-y-6 lg:items-start">
            <div className="lg:col-span-2">
              <h3 className={subTitleCls}>Kontribusi Penjualan &amp; Keuntungan per Produk</h3>
              <div className={boards2}>
                <div>
                  <InnerLabel>Top 10 Penyumbang Penjualan</InnerLabel>
                  <Leaderboard
                    items={contribution.revenueByProduct}
                    bars
                    onPick={setKode}
                    valueFormatter={fmtRpShort}
                    emptyMessage="Belum ada penjualan pada periode ini."
                  />
                </div>
                <div>
                  <InnerLabel>Top 10 Penyumbang Keuntungan</InnerLabel>
                  <Leaderboard
                    items={contribution.profitByProduct}
                    bars
                    onPick={setKode}
                    valueFormatter={fmtRpShort}
                    emptyMessage="Belum ada keuntungan pada periode ini."
                  />
                </div>
              </div>
            </div>

            <div>
              <h3 className={subTitleCls}>Penjualan per Jenis Bahan</h3>
              <Leaderboard
                items={productMix}
                bars
                labelKey="bahan"
                mono={false}
                valueFormatter={(v) => fmtRpShort(v)}
                emptyMessage="Belum ada penjualan pada periode ini."
              />
            </div>

            <div>
              <h3 className={subTitleCls}>Produk Paling Berpengaruh</h3>
              <p className="text-sm text-aurum-text-muted mb-3">
                {pareto.totalProducts > 0
                  ? `${fmtNumber(pareto.productsFor80Pct)} dari ${fmtNumber(pareto.totalProducts)} produk menyumbang 80% penjualan.`
                  : "Belum ada penjualan."}
              </p>
              <Leaderboard
                items={paretoItems}
                onPick={setKode}
                valueFormatter={(v) => `${v}%`}
                emptyMessage="Belum ada penjualan pada periode ini."
              />
            </div>

            <div className="lg:col-span-full">
              <h3 className={subTitleCls}>Kelompok Produk Penting</h3>
              <SplitBar
                columns="grid-cols-3"
                parts={[
                  {
                    color: "lime",
                    label: "Kelompok A",
                    size: abcClassification.a.revenuePct,
                    value: `${fmtNumber(abcClassification.a.count)} kode`,
                    sub: `${fmtPct1(abcClassification.a.revenuePct)} penjualan`,
                  },
                  {
                    color: "sky",
                    label: "Kelompok B",
                    size: abcClassification.b.revenuePct,
                    value: `${fmtNumber(abcClassification.b.count)} kode`,
                    sub: `${fmtPct1(abcClassification.b.revenuePct)} penjualan`,
                  },
                  {
                    color: "peach",
                    label: "Kelompok C",
                    size: abcClassification.c.revenuePct,
                    value: `${fmtNumber(abcClassification.c.count)} kode`,
                    sub: `${fmtPct1(abcClassification.c.revenuePct)} penjualan`,
                  },
                ]}
              />
            </div>
          </div>
        </details>

        <details className="group xl:order-6" open={isWide}>
          <AccordionHeader>Penyumbang Penjualan Terbesar</AccordionHeader>

          <div className="space-y-6">
            <div>
              <h3 className={subTitleCls}>
                Penyumbang Penjualan Terbesar (Produk &amp; Pelanggan)
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
                <KpiCard
                  label="Top 5 Produk"
                  value={fmtPct1(revenueConcentration.top5Pct)}
                  sub="dari total penjualan"
                />
                <KpiCard
                  label="Top 10 Produk"
                  value={fmtPct1(revenueConcentration.top10Pct)}
                  sub="dari total penjualan"
                />
                <KpiCard
                  label="Pelanggan Utama"
                  value={fmtPct1(customerConcentration.top5Pct)}
                  sub={`dari ${fmtNumber(customerConcentration.totalIdentifiedCustomers)} pelanggan bernama`}
                />
              </div>
            </div>

            <div>
              <h3 className={subTitleCls}>Cabang Penyumbang Penjualan Terbesar</h3>
              {marketParts.length === 0 ? (
                <p className="text-sm text-aurum-text-muted text-center py-5">
                  Belum ada penjualan pada periode ini.
                </p>
              ) : (
                <SplitBar parts={marketParts} />
              )}
            </div>
          </div>
        </details>

        <details className="group xl:order-2" open={isWide}>
          <AccordionHeader>Pelanggan Baru vs Lama</AccordionHeader>
          <SplitBar
            columns="grid-cols-2"
            parts={[
              {
                color: "lilac",
                label: "Omset Pelanggan Baru",
                size: newVsReturning.newRevenue,
                value: fmtRpShort(newVsReturning.newRevenue),
                sub: `${fmtNumber(newVsReturning.newCustomerCount)} pelanggan baru`,
              },
              {
                color: "lime",
                label: "Omset Pelanggan Lama",
                size: newVsReturning.returningRevenue,
                value: fmtRpShort(newVsReturning.returningRevenue),
                sub: `${fmtNumber(newVsReturning.returningCustomerCount)} pelanggan lama`,
              },
            ]}
          />
          {newVsReturning.anonymousRevenue > 0 && (
            <p className="text-sm text-aurum-text-muted mt-3">
              {fmtRp(newVsReturning.anonymousRevenue)} dari transaksi tanpa nama pembeli tidak
              termasuk di atas.
            </p>
          )}
        </details>

        <details className="group xl:order-7" open={isWide}>
          <AccordionHeader>Waktu Penjualan</AccordionHeader>
          <div className={boards2}>
            <div>
              <InnerLabel>Performa per Hari</InnerLabel>
              <TimeColumns kind="weekday" rows={weekdayPerformance} />
            </div>
            <div>
              <InnerLabel>Performa per Jam (WIB)</InnerLabel>
              <TimeColumns kind="hour" rows={hourlyPerformance} />
            </div>
            <div className="lg:col-span-2">
              <InnerLabel>Hari Kerja vs Akhir Pekan</InnerLabel>
              <SplitBar
                columns="grid-cols-2"
                parts={[
                  {
                    color: "sky",
                    label: "Hari Kerja (Sen-Jum)",
                    size: salesDistribution.weekday.revenue,
                    value: fmtRpShort(salesDistribution.weekday.revenue),
                    sub: `${fmtNumber(salesDistribution.weekday.qty)} pcs · ${fmtNumber(salesDistribution.weekday.transaksi)} transaksi`,
                  },
                  {
                    color: "peach",
                    label: "Akhir Pekan (Sab-Min)",
                    size: salesDistribution.weekend.revenue,
                    value: fmtRpShort(salesDistribution.weekend.revenue),
                    sub: `${fmtNumber(salesDistribution.weekend.qty)} pcs · ${fmtNumber(salesDistribution.weekend.transaksi)} transaksi`,
                  },
                ]}
              />
            </div>
          </div>
        </details>

        <details
          id={FOCUS.marginRisk}
          open={isWide || focus === FOCUS.marginRisk}
          className="group scroll-mt-32 xl:order-4"
        >
          <AccordionHeader>Risiko Keuntungan</AccordionHeader>
          <div className={boards2}>
            <div>
              <InnerLabel>Rugi (Persentase Keuntungan Negatif)</InnerLabel>
              <Leaderboard
                items={negativeMarginItems}
                onPick={setKode}
                valueFormatter={fmtPct1}
                valueClassName={() => "text-red-600 dark:text-red-400"}
                emptyMessage="Tidak ada produk yang terjual rugi."
              />
            </div>
            <div>
              <InnerLabel>Persentase Keuntungan Rendah</InnerLabel>
              <Leaderboard
                items={lowMarginItems}
                onPick={setKode}
                valueFormatter={fmtPct1}
                valueClassName={() => "text-amber-500"}
                emptyMessage="Tidak ada produk dengan persentase keuntungan rendah."
              />
            </div>
          </div>
        </details>
      </div>
      <CodeDetail kode={kode} onClose={() => setKode(null)} />
    </div>
  );
}
