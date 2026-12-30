import { EmptyState, Figure, GroupLabel, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import type { LocalSale } from "../../../lib/db";
import type { LaporanSubTab } from "../subTabs";
import { buyerTotals, piecesByCode } from "../utils";
import ProductTotals from "./ProductTotals";

const TOP = 5;
/** Fills the height of a laptop screen. */
const TOP_WIDE = 12;

export default function LaporanRingkasan({
  sales,
  onNavigate,
}: {
  sales: LocalSale[];
  onNavigate: (subTab: LaporanSubTab) => void;
}) {
  const realSales = sales.filter((s) => s.type !== "retur");
  const omset = realSales.reduce((s, t) => s + (t.total ?? 0), 0);
  const products = piecesByCode(realSales);
  const totalPcs = products.reduce((s, p) => s + p.qty, 0);
  const wide = useWideScreen(TABLE_WIDTH);
  const topBuyer = buyerTotals(realSales)[0];

  const omsetFigure = (
    <Figure
      highlight
      label="Omset"
      value={`Rp ${formatHarga(omset) || "0"}`}
      note={`${realSales.length} transaksi, ${totalPcs} pcs. Lihat transaksi`}
      onOpen={() => onNavigate("transaksi")}
    />
  );
  const best =
    products.length === 0 ? (
      <EmptyState message="Belum ada penjualan di periode ini." />
    ) : (
      <>
        <GroupLabel>Paling laku</GroupLabel>
        <ProductTotals rows={products.slice(0, wide ? TOP_WIDE : TOP)} />
      </>
    );
  const buyer = topBuyer && (
    <>
      <GroupLabel>Pembeli terbesar</GroupLabel>
      <PhotoRow
        showPhoto={false}
        className="!py-2 !px-4"
        title={topBuyer.nama}
        aside={`Rp ${formatHarga(topBuyer.total) || "0"}`}
      >
        <RowMeta>{topBuyer.count} transaksi</RowMeta>
      </PhotoRow>
    </>
  );

  if (wide) {
    return (
      <div className="px-4 pb-6 grid grid-cols-[minmax(280px,1fr)_minmax(0,2.6fr)] gap-4 items-start">
        <div className="pt-3">
          {omsetFigure}
          {buyer}
        </div>
        <div>{best}</div>
      </div>
    );
  }
  return (
    <div className="px-4 pb-6">
      {omsetFigure}
      {best}
      {buyer}
    </div>
  );
}
