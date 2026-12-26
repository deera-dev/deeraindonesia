import type { ReactNode } from "react";
import { useAnalyticsExecutive } from "../../hooks";
import type { BusinessHealthItem, PrioritizedQuickActions, QuickActionItem } from "../../schema";
import { fmtNumber, fmtPercent, fmtRpShort } from "../../utils";
import { sectionTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import InsightCard from "../shared/InsightCard";
import KpiCard from "../shared/KpiCard";
import LoadingState from "../shared/LoadingState";

const STATUS_DOT: Record<BusinessHealthItem["status"], string> = {
  green: "bg-emerald-500",
  yellow: "bg-amber-500",
  red: "bg-red-500",
};

const PRIORITY_META: Record<
  keyof PrioritizedQuickActions,
  { title: string; dot: string; border: string }
> = {
  tinggi: {
    title: "Prioritas Tinggi",
    dot: "bg-red-500",
    border: "border-red-300 dark:border-red-900",
  },
  sedang: {
    title: "Prioritas Sedang",
    dot: "bg-amber-500",
    border: "border-amber-300 dark:border-amber-900",
  },
  rendah: {
    title: "Prioritas Rendah",
    dot: "bg-emerald-500",
    border: "border-emerald-300 dark:border-emerald-900",
  },
};

function fmtSignedPct(v: number | null | undefined) {
  if (v == null) return "Data belum cukup";
  const n = Number(v) || 0;
  return `${n > 0 ? "+" : ""}${n}%`;
}

function SectionDescription({ children }: { children: ReactNode }) {
  return <p className="text-xs text-aurum-text-muted -mt-1.5 mb-3">{children}</p>;
}

function ListRow({
  title,
  detail,
  dotClassName,
}: {
  title: ReactNode;
  detail?: ReactNode;
  dotClassName?: string;
}) {
  return (
    <div className="flex items-start gap-2.5 px-3 py-2.5">
      {dotClassName && (
        <span className={`flex-shrink-0 w-2.5 h-2.5 rounded-full mt-1 ${dotClassName}`} />
      )}
      <div className="min-w-0">
        <p className="text-sm font-semibold text-aurum-text break-words">{title}</p>
        {detail && <p className="text-xs text-aurum-text-muted break-words mt-0.5">{detail}</p>}
      </div>
    </div>
  );
}

function TextList({
  items,
  emptyMessage,
  bulletClassName = "bg-aurum-accent",
}: {
  items: readonly ReactNode[];
  emptyMessage: string;
  bulletClassName?: string;
}) {
  if (!items.length) {
    return <p className="text-sm text-aurum-text-muted text-center py-5">{emptyMessage}</p>;
  }
  return (
    <ul className="space-y-2.5">
      {items.map((text, i) => (
        <li key={i} className="flex items-start gap-2.5 text-sm text-aurum-text break-words">
          <span className={`flex-shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full ${bulletClassName}`} />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

function PriorityGroup({
  priorityKey,
  items,
}: {
  priorityKey: keyof PrioritizedQuickActions;
  items: readonly QuickActionItem[];
}) {
  if (!items.length) return null;
  const meta = PRIORITY_META[priorityKey];
  return (
    <div className={`bg-aurum-surface border ${meta.border} p-3`}>
      <div className="flex items-center gap-2 mb-2">
        <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
        <p className="text-[11px] font-editorial tracking-[0.15em] uppercase text-aurum-text-muted">
          {meta.title}
        </p>
      </div>
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="text-sm text-aurum-text break-words">
            {it.label}
            {it.detail && (
              <span className="block text-xs text-aurum-text-muted mt-0.5">{it.detail}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ExecutiveTab() {
  const {
    kpi,
    businessHealth,
    biggestOpportunity,
    biggestRisk,
    insights,
    recommendations,
    forecastSummary,
    inventorySummary,
    quickActionsPrioritized,
    loading,
    error,
    refetch,
  } = useAnalyticsExecutive();

  if (error) {
    return <ErrorState message="Gagal memuat Ringkasan Bisnis." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-7 sm:space-y-8">
        <section>
          <h2 className={sectionTitleCls}>Kondisi Bisnis Hari Ini</h2>
          <LoadingState variant="kpi" />
        </section>
        <section>
          <h2 className={sectionTitleCls}>Kesehatan Bisnis</h2>
          <LoadingState variant="list" rows={3} />
        </section>
        <section>
          <h2 className={sectionTitleCls}>Tindakan Prioritas</h2>
          <LoadingState variant="list" rows={3} />
        </section>
      </div>
    );
  }

  const hasQuickActions =
    quickActionsPrioritized.tinggi.length > 0 ||
    quickActionsPrioritized.sedang.length > 0 ||
    quickActionsPrioritized.rendah.length > 0;

  const hasForecast = forecastSummary.revenue.es != null || forecastSummary.sales.es != null;

  return (
    <div className="space-y-7 sm:space-y-8">
      <section>
        <h2 className={sectionTitleCls}>Kondisi Bisnis Hari Ini</h2>
        <SectionDescription>
          Angka paling penting pada periode yang Anda pilih di filter atas.
        </SectionDescription>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
          <KpiCard
            label="Total Penjualan"
            value={fmtRpShort(kpi.revenue)}
            hint="Total nilai seluruh penjualan."
            accent
          />
          <KpiCard
            label="Keuntungan"
            value={fmtRpShort(kpi.profit)}
            hint="Total keuntungan setelah dikurangi modal."
            warn={kpi.profit > 0}
          />
          <KpiCard
            label="Persentase Keuntungan"
            value={fmtPercent(kpi.marginPct)}
            hint="Berapa persen dari penjualan yang menjadi keuntungan."
          />
          <KpiCard
            label="Pertumbuhan Bulanan"
            value={fmtSignedPct(kpi.growthMomPct)}
            hint="Perbandingan penjualan bulan ini vs bulan lalu."
          />
        </div>
        <details className="mt-3 group">
          <summary className="cursor-pointer select-none text-xs font-editorial tracking-[0.12em] uppercase text-aurum-text-muted hover:text-aurum-text transition list-none flex items-center gap-1.5">
            <span className="inline-block transition-transform group-open:rotate-90">›</span>
            Lihat Detail Angka Lainnya
          </summary>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 mt-3">
            <KpiCard label="Pelanggan" value={fmtNumber(kpi.customer)} sub="pelanggan" />
            <KpiCard label="Transaksi" value={fmtNumber(kpi.transaksi)} sub="transaksi" />
            <KpiCard
              label="Pelanggan Kembali"
              value={fmtNumber(kpi.repeatCustomer)}
              sub="belanja lagi"
            />
          </div>
        </details>
      </section>

      <section>
        <h2 className={sectionTitleCls}>Kesehatan Bisnis</h2>
        <SectionDescription>
          Status singkat tiap aspek bisnis — hijau berarti sehat, kuning perlu diperhatikan, merah
          perlu tindakan.
        </SectionDescription>
        <div className="bg-aurum-surface border border-aurum-border divide-y divide-aurum-border">
          {businessHealth.map((h, i) => (
            <ListRow
              key={i}
              title={h.label}
              detail={h.detail}
              dotClassName={STATUS_DOT[h.status] ?? "bg-aurum-text-muted"}
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className={sectionTitleCls}>Tindakan Prioritas</h2>
        <SectionDescription>
          Apa yang sebaiknya Anda lakukan sekarang, diurutkan dari yang paling mendesak.
        </SectionDescription>
        {!hasQuickActions ? (
          <div className="border border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/20 px-4 py-6 text-center">
            <p className="text-sm text-emerald-700 dark:text-emerald-400 font-semibold">
              Kondisi bisnis Anda sedang baik.
            </p>
            <p className="text-xs text-aurum-text-muted mt-1">
              Tidak ada tindakan mendesak yang perlu dilakukan saat ini.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <PriorityGroup priorityKey="tinggi" items={quickActionsPrioritized.tinggi} />
            <PriorityGroup priorityKey="sedang" items={quickActionsPrioritized.sedang} />
            <PriorityGroup priorityKey="rendah" items={quickActionsPrioritized.rendah} />
          </div>
        )}
      </section>

      <section>
        <h2 className={sectionTitleCls}>Risiko Terbesar</h2>
        <SectionDescription>
          Produk yang berpotensi merugikan bisnis Anda kalau dibiarkan.
        </SectionDescription>
        {biggestRisk.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-5">
            Tidak ada risiko signifikan terdeteksi.
          </p>
        ) : (
          <div className="bg-aurum-surface border border-aurum-border divide-y divide-aurum-border">
            {biggestRisk.map((r, i) => (
              <ListRow
                key={i}
                title={`${r.kode} — ${r.category}`}
                detail={r.detail}
                dotClassName="bg-red-500"
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className={sectionTitleCls}>Peluang Terbesar</h2>
        <SectionDescription>
          Produk yang layak Anda siapkan lebih banyak karena permintaannya tinggi.
        </SectionDescription>
        {biggestOpportunity.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-5">
            Belum ada rekomendasi restock dari perkiraan penjualan pada periode ini.
          </p>
        ) : (
          <div className="bg-aurum-surface border border-aurum-border divide-y divide-aurum-border">
            {biggestOpportunity.map((o, i) => (
              <ListRow key={i} title={o.kode} detail={o.detail} dotClassName="bg-emerald-500" />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className={sectionTitleCls}>Insight Bisnis</h2>
        <SectionDescription>
          Hal-hal penting yang perlu Anda ketahui, disimpulkan langsung dari data penjualan.
        </SectionDescription>
        <TextList
          items={insights}
          emptyMessage="Belum ada insight yang bisa disimpulkan dari data periode ini."
          bulletClassName="bg-aurum-accent"
        />
      </section>

      <section>
        <h2 className={sectionTitleCls}>Rekomendasi</h2>
        <SectionDescription>
          Saran langkah selanjutnya berdasarkan kondisi bisnis Anda saat ini.
        </SectionDescription>
        <TextList
          items={recommendations}
          emptyMessage="Belum ada rekomendasi untuk periode ini."
          bulletClassName="bg-emerald-500"
        />
      </section>

      <section>
        <h2 className={sectionTitleCls}>Prediksi Singkat</h2>
        <SectionDescription>
          Perkiraan penjualan periode berikutnya, berdasarkan pola penjualan sebelumnya — bukan
          jaminan.
        </SectionDescription>
        {!hasForecast ? (
          <p className="text-sm text-aurum-text-muted text-center py-5">
            Riwayat penjualan belum cukup panjang untuk membuat perkiraan.
          </p>
        ) : (
          <InsightCard
            label="Perkiraan Penjualan Berikutnya"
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
      </section>

      <section>
        <h2 className={sectionTitleCls}>Ringkasan Persediaan</h2>
        <SectionDescription>Perkiraan nilai dan daya tahan stok Anda saat ini.</SectionDescription>
        <InsightCard
          label="Nilai & Ketahanan Stok"
          primary={fmtRpShort(inventorySummary.totalInventoryValue)}
          metric={`Cukup untuk sekitar ${fmtNumber(inventorySummary.daysOfInventory)} hari penjualan, jika penjualan tetap seperti sekarang.`}
        />
      </section>
    </div>
  );
}
