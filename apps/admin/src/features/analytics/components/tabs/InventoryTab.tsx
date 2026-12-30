import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import type { ReactNode } from "react";
import { FOCUS } from "../../constants";
import { useAnalyticsInventory } from "../../hooks";
import { fmtDecimal, fmtNumber, fmtRpShort } from "../../utils";
import {
  boards2,
  sectionPair,
  sectionTitleCls,
  statLabelCls,
  statValueCls,
  subTitleCls,
} from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import KpiCard from "../shared/KpiCard";
import Leaderboard, { type MetricValue } from "../shared/Leaderboard";
import LoadingState from "../shared/LoadingState";

function fmtDays(v: MetricValue) {
  return v == null ? "Belum pernah terjual" : `${fmtNumber(v)} hari`;
}

function fmtCoverDays(v: MetricValue) {
  return `${fmtDecimal(v)} hari cover`;
}

function DetailsHeader({ children }: { children: ReactNode }) {
  return (
    <summary className="cursor-pointer select-none list-none">
      <h2 className={`${sectionTitleCls} inline-flex items-center gap-1.5`}>
        <span className="inline-block transition-transform group-open:rotate-90">›</span>
        {children}
      </h2>
    </summary>
  );
}

export default function InventoryTab({ focus }: { focus?: string } = {}) {
  const {
    summary,
    stockHealth,
    deadStock,
    agingStock,
    overstock,
    understock,
    suggestedRestock,
    restockPriority,
    stockRiskIndicator,
    loading,
    error,
    refetch,
  } = useAnalyticsInventory();
  const isWide = useWideScreen(TABLE_WIDTH);

  if (error) {
    return <ErrorState message="Gagal memuat Persediaan." onRetry={refetch} />;
  }

  if (loading) {
    return (
      <div className="space-y-7 sm:space-y-8">
        <section>
          <h2 className={sectionTitleCls}>Ringkasan Persediaan</h2>
          <LoadingState variant="kpi" />
        </section>
        <section>
          <h2 className={sectionTitleCls}>Kesehatan Stok</h2>
          <LoadingState variant="list" rows={3} />
        </section>
        <section>
          <h2 className={sectionTitleCls}>Saran Tambah Stok</h2>
          <LoadingState variant="list" rows={4} />
        </section>
      </div>
    );
  }

  const riskItems = stockRiskIndicator.map((r) => ({
    kode: r.kode,
    value:
      r.category === "dead"
        ? "Tidak bergerak (belum pernah terjual)"
        : `Kritis · ${fmtDecimal(r.value)} hari cover`,
  }));

  return (
    <div className="space-y-7 sm:space-y-8">
      <section>
        <h2 className={sectionTitleCls}>Ringkasan Persediaan</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
          <KpiCard
            label="Nilai Persediaan"
            value={fmtRpShort(summary.totalInventoryValue)}
            hint="Total nilai seluruh stok yang Anda miliki, dihitung dari harga modal."
            accent
          />
          <KpiCard label="Jenis Produk Berstok" value={fmtNumber(summary.totalSkuWithStock)} />
          <KpiCard
            label="Kecukupan Stok"
            value={`${fmtDecimal(summary.daysOfInventory)} hari`}
            hint="Perkiraan berapa hari stok masih cukup jika penjualan tetap seperti sekarang."
          />
          <KpiCard
            label="Perputaran Stok"
            value={`${fmtDecimal(summary.inventoryTurnover)}x`}
            sub="periode filter"
            hint="Seberapa sering stok terjual habis dan diisi ulang pada periode ini."
          />
        </div>
      </section>

      <section>
        <h2 className={sectionTitleCls}>Kesehatan Stok</h2>
        <div className="grid grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 text-center lg:rounded-[22px] lg:bg-aurum-surface lg:p-4">
          <div className="min-w-0">
            <p className={statLabelCls}>Tidak Bergerak</p>
            <p className={statValueCls}>{fmtNumber(stockHealth.dead)}</p>
          </div>
          <div className="min-w-0">
            <p className={statLabelCls}>Kritis</p>
            <p className={statValueCls}>{fmtNumber(stockHealth.critical)}</p>
          </div>
          <div className="min-w-0">
            <p className={statLabelCls}>Menipis</p>
            <p className={statValueCls}>{fmtNumber(stockHealth.low)}</p>
          </div>
          <div className="min-w-0">
            <p className={statLabelCls}>Sehat</p>
            <p className={statValueCls}>{fmtNumber(stockHealth.healthy)}</p>
          </div>
          <div className="min-w-0">
            <p className={statLabelCls}>Stok Berlebih</p>
            <p className={statValueCls}>{fmtNumber(stockHealth.overstock)}</p>
          </div>
          <div className="min-w-0">
            <p className={statLabelCls}>Tidak Laku</p>
            <p className={statValueCls}>{fmtNumber(stockHealth.noMovementPeriod)}</p>
          </div>
        </div>
      </section>

      <div className={sectionPair}>
        <section id={FOCUS.restock} className="scroll-mt-32">
          <h2 className={sectionTitleCls}>Saran Tambah Stok</h2>
          <div className={boards2}>
            <div>
              <h3 className={subTitleCls}>Saran Restock</h3>
              <Leaderboard
                items={suggestedRestock}
                valueFormatter={(v) => `${fmtNumber(v)} pcs`}
                emptyMessage="Tidak ada saran restock saat ini."
              />
            </div>
            <div>
              <h3 className={subTitleCls}>Prioritas Restock</h3>
              <Leaderboard
                items={restockPriority}
                valueFormatter={(v) => `${fmtRpShort(v)} /hari`}
                emptyMessage="Tidak ada produk prioritas restock saat ini."
              />
            </div>
          </div>
        </section>

        <details
          id={FOCUS.deadStock}
          open={isWide || focus === FOCUS.deadStock}
          className="group scroll-mt-32"
        >
          <DetailsHeader>Stok Tidak Bergerak</DetailsHeader>
          <div className={boards2}>
            <div>
              <h3 className={subTitleCls}>Belum Pernah Terjual</h3>
              <Leaderboard
                items={deadStock}
                valueFormatter={fmtDays}
                emptyMessage="Tidak ada produk yang belum pernah terjual."
              />
            </div>
            <div>
              <h3 className={subTitleCls}>Sudah Lama Tidak Terjual</h3>
              <Leaderboard
                items={agingStock}
                valueFormatter={fmtDays}
                emptyMessage="Belum ada data usia stok."
              />
            </div>
          </div>
        </details>

        <details open={isWide || focus === FOCUS.stockShort} className="group">
          <DetailsHeader>Stok Berlebih &amp; Kurang</DetailsHeader>
          <div className={boards2}>
            <div>
              <h3 className={subTitleCls}>Stok Berlebih</h3>
              <Leaderboard
                items={overstock}
                valueFormatter={fmtCoverDays}
                emptyMessage="Tidak ada produk dengan stok berlebih."
              />
            </div>
            <div id={FOCUS.stockShort} className="scroll-mt-32">
              <h3 className={subTitleCls}>Stok Kurang</h3>
              <Leaderboard
                items={understock}
                valueFormatter={fmtCoverDays}
                valueClassName={() => "text-amber-500"}
                emptyMessage="Tidak ada produk dengan stok kurang."
              />
            </div>
          </div>
        </details>

        <details className="group" open={isWide}>
          <DetailsHeader>Indikator Risiko Stok</DetailsHeader>
          <Leaderboard
            items={riskItems}
            valueFormatter={(v) => v}
            valueClassName={(v) =>
              typeof v === "string" && v.startsWith("Tidak bergerak")
                ? "text-red-600 dark:text-red-400"
                : "text-amber-500"
            }
            emptyMessage="Tidak ada produk berisiko saat ini."
          />
        </details>
      </div>
    </div>
  );
}
