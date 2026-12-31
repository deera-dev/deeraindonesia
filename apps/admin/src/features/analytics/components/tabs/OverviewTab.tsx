import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { money } from "../../../../shared/components/charts/format";
import Tile from "../../../../shared/components/charts/Tile";
import { useAnalyticsFilter, useAnalyticsOverview, usePiecesWithoutCost } from "../../hooks";
import { rangeText } from "../../periods";
import { fmtNumber, fmtRp, fmtRpShort } from "../../utils";
import { sectionTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import InsightCard from "../shared/InsightCard";
import KpiCard from "../shared/KpiCard";
import LoadingState from "../shared/LoadingState";
import MarketTiles from "../shared/MarketTiles";

export default function OverviewTab() {
  const { kpi, quickInsight, marketSummary, loading, error, refetch } = useAnalyticsOverview();
  const { filter } = useAnalyticsFilter();
  const countWithoutCost = usePiecesWithoutCost();
  const unknown = countWithoutCost(filter);
  const isProfitKnown = unknown < Math.max(1, kpi.totalQty);

  if (error) {
    return <ErrorState message="Gagal memuat Ringkasan Penjualan." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-7 sm:space-y-8">
        <section>
          <h2 className={sectionTitleCls}>Angka Penting</h2>
          <LoadingState variant="kpi" />
        </section>
        <section>
          <h2 className={sectionTitleCls}>Sorotan</h2>
          <LoadingState variant="kpi" />
        </section>
        <section>
          <h2 className={sectionTitleCls}>Ringkasan per Cabang</h2>
          <LoadingState variant="list" rows={3} />
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-7 sm:space-y-8">
      <section>
        <h2 className={sectionTitleCls}>Angka Penting</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 mb-2.5 sm:mb-3">
          <Tile
            look="lime"
            label="Total Penjualan"
            value={money(kpi.totalRevenue)}
            note={rangeText(filter)}
          />
          <Tile
            look="lilac"
            label={kpi.totalProfit < 0 ? "Rugi" : "Keuntungan"}
            value={isProfitKnown ? money(Math.abs(kpi.totalProfit)) : "Belum ketahuan"}
            note={
              unknown > 0
                ? `${fmtNumber(unknown)} pcs belum ada HPP-nya, jadi untungnya belum pas`
                : "Setelah dikurangi modal barangnya"
            }
          />
        </div>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3">
          <KpiCard label="Produk Terjual" value={fmtNumber(kpi.totalQty)} sub="pcs" />
          <KpiCard label="Jumlah Transaksi" value={fmtNumber(kpi.totalTransaksi)} sub="transaksi" />
          <KpiCard label="Jumlah Pelanggan" value={fmtNumber(kpi.totalCustomer)} sub="pelanggan" />
          <KpiCard
            label="Rata-rata Belanja"
            value={fmtRpShort(kpi.aov)}
            hint="Rata-rata besar belanja pelanggan per transaksi."
          />
        </div>
      </section>

      <section>
        <h2 className={sectionTitleCls}>Sorotan</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <InsightCard
            label="Produk Terlaris"
            primary={quickInsight.produkTerlaris?.kode ?? "—"}
            metric={
              quickInsight.produkTerlaris
                ? `${fmtNumber(quickInsight.produkTerlaris.value)} pcs terjual`
                : "Belum ada data"
            }
            accent
          />
          <InsightCard
            label="Produk Paling Untung"
            primary={quickInsight.produkProfitTertinggi?.kode ?? "—"}
            metric={
              quickInsight.produkProfitTertinggi
                ? fmtRp(quickInsight.produkProfitTertinggi.value)
                : "Belum ada data"
            }
          />
          <InsightCard
            label="Cabang Terbaik"
            primary={
              quickInsight.pasarTerbaik
                ? ((LOCATION_LABELS as Record<string, string>)[
                    quickInsight.pasarTerbaik.location ?? ""
                  ] ?? quickInsight.pasarTerbaik.location)
                : "—"
            }
            metric={
              quickInsight.pasarTerbaik
                ? `${fmtRp(quickInsight.pasarTerbaik.value)} keuntungan`
                : "Belum ada data"
            }
            accent
          />
          <InsightCard
            label="Pelanggan Terbaik"
            primary={quickInsight.customerTerbaik?.nama ?? "—"}
            metric={
              quickInsight.customerTerbaik
                ? fmtRp(quickInsight.customerTerbaik.value)
                : "Belum ada data"
            }
          />
        </div>
      </section>

      <section>
        <h2 className={sectionTitleCls}>Ringkasan per Cabang</h2>
        {marketSummary.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-6">
            Belum ada transaksi pada periode ini.
          </p>
        ) : (
          <MarketTiles
            markets={marketSummary}
            unknownAt={(location) => countWithoutCost(filter, location)}
          />
        )}
      </section>
    </div>
  );
}
