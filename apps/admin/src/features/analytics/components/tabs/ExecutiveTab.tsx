import { Figure } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useAnalyticsExecutive } from "../../hooks";
import type { BusinessHealthItem, QuickActionTarget } from "../../schema";
import { fmtNumber, fmtPercent, fmtRpShort } from "../../utils";
import { sectionTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import InsightCard from "../shared/InsightCard";
import KpiCard from "../shared/KpiCard";
import LoadingState from "../shared/LoadingState";
import { Empty, ListRow, Section, TextList } from "./ExecutiveParts";
import PriorityActions from "./PriorityActions";

const STATUS_DOT: Record<BusinessHealthItem["status"], string> = {
  green: "bg-aurum-success",
  yellow: "bg-aurum-warning",
  red: "bg-aurum-danger",
};

const STOCK_UNREAD = "Data stoknya belum kebaca.";

function fmtSignedPct(v: number | null | undefined) {
  if (v == null) return "Data belum cukup";
  const n = Number(v) || 0;
  return `${n > 0 ? "+" : ""}${n}%`;
}

export default function ExecutiveTab({ onOpen }: { onOpen: (target: QuickActionTarget) => void }) {
  const {
    kpi,
    businessHealth,
    biggestOpportunity,
    biggestRisk,
    insights,
    recommendations,
    forecastSummary,
    inventorySummary,
    stock,
    incomplete,
    loading,
    error,
    refetch,
  } = useAnalyticsExecutive();
  const isWide = useWideScreen(TABLE_WIDTH);

  if (error) {
    return <ErrorState message="Gagal memuat Ringkasan Bisnis." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <LoadingState variant="kpi" />
        <h2 className={sectionTitleCls}>Tindakan Prioritas</h2>
        <LoadingState variant="list" rows={3} />
      </div>
    );
  }

  const hasForecast = forecastSummary.revenue.es != null || forecastSummary.sales.es != null;
  const needCheck = businessHealth.filter((h) => h.status !== "green").length;

  const otherFigures = (
    <>
      <KpiCard
        label="% Untung"
        value={fmtPercent(kpi.marginPct)}
        hint="Berapa persen dari penjualan yang menjadi keuntungan."
      />
      <KpiCard
        label="Naik per Bulan"
        value={fmtSignedPct(kpi.growthMomPct)}
        hint="Penjualan bulan lalu dibanding bulan sebelumnya."
      />
      <KpiCard label="Pelanggan" value={fmtNumber(kpi.customer)} sub="pelanggan" />
      <KpiCard label="Transaksi" value={fmtNumber(kpi.transaksi)} sub="transaksi" />
      <KpiCard label="Pelanggan Ulang" value={fmtNumber(kpi.repeatCustomer)} sub="belanja lagi" />
    </>
  );

  return (
    <div className="space-y-3">
      {incomplete && (
        <ErrorState
          message="Sebagian data belum kebaca, jadi angka 0 di halaman ini belum tentu benar."
          onRetry={refetch}
        />
      )}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-10 2xl:grid-cols-[repeat(16,minmax(0,1fr))] lg:[&>*]:col-span-2 lg:[&>*:nth-child(-n+2)]:col-span-5 2xl:[&>*:nth-child(-n+2)]:col-span-3">
        <Figure
          label="Total Penjualan"
          value={fmtRpShort(kpi.revenue)}
          note="Total nilai seluruh penjualan."
          highlight
        />
        <Figure
          label="Keuntungan"
          value={fmtRpShort(kpi.profit)}
          note="Total keuntungan setelah dikurangi modal."
        />
        {isWide && otherFigures}
      </div>

      <section>
        <h2 className="px-1 pt-2 font-body text-lg font-extrabold text-aurum-text">
          Tindakan Prioritas
        </h2>
        <p className="px-1 pb-1 font-body text-sm text-aurum-text-muted">
          Dari stok sekarang dan penjualan 90 hari terakhir di semua pasar, nggak ikut saringan di
          atas.
        </p>
        {stock.error ? (
          <ErrorState message="Gagal memuat data stok dan penjualannya." onRetry={stock.refetch} />
        ) : (
          <PriorityActions actions={stock.actions} onOpen={onOpen} />
        )}
      </section>

      <div className="grid grid-cols-1 gap-2 pt-2 lg:grid-cols-2 xl:grid-cols-3 items-start">
        {!isWide && (
          <Section title="Angka lainnya">
            <div className="grid grid-cols-2 gap-2">{otherFigures}</div>
          </Section>
        )}

        <Section
          title="Kesehatan Bisnis"
          note={needCheck > 0 ? `${needCheck} perlu dicek` : "semua baik"}
        >
          <div className="divide-y divide-aurum-border">
            {businessHealth.map((h, i) => (
              <ListRow
                key={i}
                title={h.label}
                detail={h.detail}
                dotClassName={STATUS_DOT[h.status] ?? "bg-aurum-text-muted"}
              />
            ))}
          </div>
        </Section>

        <Section title="Risiko Terbesar" note={`${biggestRisk.length} produk`}>
          {biggestRisk.length === 0 ? (
            <Empty>
              {stock.error
                ? STOCK_UNREAD
                : "Nggak ada barang yang lama nggak laku atau kejual rugi."}
            </Empty>
          ) : (
            <div className="divide-y divide-aurum-border">
              {biggestRisk.map((r, i) => (
                <ListRow
                  key={i}
                  title={`${r.kode} · ${r.category}`}
                  detail={r.detail}
                  dotClassName="bg-aurum-danger"
                />
              ))}
            </div>
          )}
        </Section>

        <Section title="Peluang Terbesar" note={`${biggestOpportunity.length} produk`}>
          {biggestOpportunity.length === 0 ? (
            <Empty>{stock.error ? STOCK_UNREAD : "Belum ada model laris yang mau habis."}</Empty>
          ) : (
            <div className="divide-y divide-aurum-border">
              {biggestOpportunity.map((o, i) => (
                <ListRow key={i} title={o.kode} detail={o.detail} dotClassName="bg-aurum-success" />
              ))}
            </div>
          )}
        </Section>

        <Section title="Insight Bisnis">
          <TextList
            items={insights}
            emptyMessage="Belum ada insight yang bisa disimpulkan dari data periode ini."
            bulletClassName="bg-aurum-accent"
          />
        </Section>

        <Section title="Rekomendasi">
          <TextList
            items={recommendations}
            emptyMessage="Belum ada rekomendasi untuk periode ini."
            bulletClassName="bg-aurum-success"
          />
        </Section>

        <div className="space-y-2">
          <Section title="Prediksi Singkat">
            {!hasForecast ? (
              <Empty>Riwayat penjualan belum cukup panjang untuk membuat perkiraan.</Empty>
            ) : (
              <InsightCard
                label="Perkiraan penjualan seminggu"
                primary={
                  forecastSummary.revenue.es != null
                    ? fmtRpShort(forecastSummary.revenue.es)
                    : "Data belum cukup"
                }
                metric={
                  forecastSummary.profit.es != null && forecastSummary.sales.es != null
                    ? `Keuntungan sekitar ${fmtRpShort(forecastSummary.profit.es)} · ${fmtNumber(forecastSummary.sales.es)} pcs terjual`
                    : "Lihat halaman Prediksi Penjualan untuk detail lengkap."
                }
                accent
              />
            )}
          </Section>

          <Section title="Ringkasan Persediaan">
            <InsightCard
              label="Nilai & Ketahanan Stok"
              primary={fmtRpShort(inventorySummary.totalInventoryValue)}
              metric={`Cukup untuk sekitar ${fmtNumber(inventorySummary.daysOfInventory)} hari penjualan, jika penjualan tetap seperti sekarang.`}
            />
          </Section>
        </div>
      </div>
    </div>
  );
}
