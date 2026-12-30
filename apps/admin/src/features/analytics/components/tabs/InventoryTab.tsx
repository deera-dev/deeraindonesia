import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import type { ReactNode } from "react";
import SplitBar, { type SplitPart } from "../../../../shared/components/charts/SplitBar";
import { FOCUS } from "../../constants";
import { useAnalyticsFilter, useAnalyticsInventory, useStockReport } from "../../hooks";
import type { QuickActionTarget } from "../../schema";
import { fmtDecimal, fmtNumber, fmtRpShort } from "../../utils";
import { boards2, sectionPair, sectionTitleCls, subTitleCls } from "../shared/classNames";
import ErrorState from "../shared/ErrorState";
import KpiCard from "../shared/KpiCard";
import Leaderboard from "../shared/Leaderboard";
import LoadingState from "../shared/LoadingState";

const LIST_LIMIT = 10;
const DEAD_LIST_LIMIT = 20;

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

export default function InventoryTab({
  focus,
  onOpen,
}: {
  focus?: string;
  onOpen: (target: QuickActionTarget) => void;
}) {
  const { filter } = useAnalyticsFilter();
  const { summary, loading, error, refetch } = useAnalyticsInventory();
  const stock = useStockReport(filter);
  const isWide = useWideScreen(TABLE_WIDTH);
  const openProduct = (kode: string) => onOpen({ page: "/stok/produk", open: kode });

  if (error || stock.error) {
    return (
      <ErrorState
        message="Gagal memuat Persediaan."
        onRetry={() => {
          refetch();
          stock.refetch();
        }}
      />
    );
  }

  if (loading || stock.loading) {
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
          <h2 className={sectionTitleCls}>Yang Bisa Dilakukan</h2>
          <LoadingState variant="list" rows={4} />
        </section>
      </div>
    );
  }

  const { lists, states } = stock;
  const health: SplitPart[] = [
    { color: "lime", label: "Lancar", size: states.moving },
    { color: "sky", label: "Barang Baru", size: states.new },
    { color: "lilac", label: "Hampir Habis", size: states.nearlyGone },
    { color: "peach", label: "Lakunya Pelan", size: states.slow },
    { color: "bad", label: "Lama Nggak Laku", size: states.idle },
    { color: "quiet", label: "Belum ke Pasar", size: states.untried },
  ].map((p) => ({ ...p, value: `${fmtNumber(p.size)} kode` }) as SplitPart);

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
            sub="di rentang tanggal yang dipilih"
            hint="Berapa kali nilai stok yang ada sekarang udah kejual di rentang itu."
          />
        </div>
      </section>

      <section>
        <h2 className={sectionTitleCls}>Kesehatan Stok</h2>
        <p className="text-sm text-aurum-text-muted -mt-1.5 mb-3">
          Jumlah kode, dari stok sekarang dan penjualan 90 hari terakhir.
        </p>
        <SplitBar parts={health} columns="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" />
      </section>

      <div className={sectionPair}>
        <section>
          <h2 className={sectionTitleCls}>Yang Bisa Dilakukan</h2>
          <div className={boards2}>
            <div>
              <h3 className={subTitleCls}>Bawa ke Pasar</h3>
              <Leaderboard
                onPick={openProduct}
                items={lists.toMarket.slice(0, LIST_LIMIT)}
                emptyMessage="Nggak ada yang numpuk di Gudang."
              />
            </div>
            <div>
              <h3 className={subTitleCls}>Model Bisa Dibikin Lagi</h3>
              <Leaderboard
                onPick={openProduct}
                items={lists.toRemake.slice(0, LIST_LIMIT)}
                emptyMessage="Belum ada model laris yang mau habis."
              />
            </div>
          </div>
        </section>

        <details
          id={FOCUS.deadStock}
          open={isWide || focus === FOCUS.deadStock}
          className="group scroll-mt-32"
        >
          <DetailsHeader>Lama Nggak Laku</DetailsHeader>
          <div className={boards2}>
            <div>
              <h3 className={subTitleCls}>30 Hari Lebih Nggak Laku</h3>
              <Leaderboard
                items={lists.longAgo.slice(0, DEAD_LIST_LIMIT)}
                onPick={openProduct}
                emptyMessage="Nggak ada yang lama nggak laku."
              />
            </div>
            <div>
              <h3 className={subTitleCls}>Belum Pernah Laku</h3>
              <Leaderboard
                items={lists.neverSold.slice(0, DEAD_LIST_LIMIT)}
                onPick={openProduct}
                emptyMessage="Semua barang lama pernah laku."
              />
            </div>
          </div>
        </details>

        <details open={isWide} className="group">
          <DetailsHeader>Lakunya Pelan &amp; Hampir Habis</DetailsHeader>
          <div className={boards2}>
            <div>
              <h3 className={subTitleCls}>Sisa Banyak, Lakunya Pelan</h3>
              <Leaderboard
                items={lists.slow.slice(0, LIST_LIMIT)}
                onPick={openProduct}
                emptyMessage="Nggak ada yang numpuk."
              />
            </div>
            <div>
              <h3 className={subTitleCls}>Hampir Habis</h3>
              <Leaderboard
                items={lists.nearlyGone.slice(0, LIST_LIMIT)}
                onPick={openProduct}
                emptyMessage="Nggak ada yang hampir habis."
              />
            </div>
          </div>
        </details>

        <details
          id={FOCUS.atLoss}
          open={isWide || focus === FOCUS.atLoss}
          className="group scroll-mt-32"
        >
          <DetailsHeader>Kejual di Bawah Modal</DetailsHeader>
          <Leaderboard
            items={lists.atLoss}
            onPick={openProduct}
            valueClassName={() => "text-aurum-danger"}
            emptyMessage="Nggak ada yang kejual rugi 30 hari terakhir."
          />
        </details>
      </div>
    </div>
  );
}
