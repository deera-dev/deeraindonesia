import { EmptyState, Figure, GroupLabel } from "@deera/shared/components/aurum";
import type { LocalSale } from "../../../lib/db";
import { piecesByCode } from "../utils";
import ProductTotals from "./ProductTotals";

export default function LaporanStok({ sales }: { sales: LocalSale[] }) {
  const keluar = piecesByCode(sales.filter((s) => s.type !== "retur"));
  const masuk = piecesByCode(sales.filter((s) => s.type === "retur"));
  const totalKeluar = keluar.reduce((s, r) => s + r.qty, 0);
  const totalMasuk = masuk.reduce((s, r) => s + r.qty, 0);

  return (
    <div className="px-4 pb-6">
      <div className="grid grid-cols-2 gap-2">
        <Figure label="Stok keluar" value={totalKeluar} note="pcs terjual" />
        <Figure label="Stok masuk" value={totalMasuk} note="pcs dari retur" />
      </div>
      {keluar.length > 0 && (
        <>
          <GroupLabel aside={`${keluar.length} kode`}>Terjual</GroupLabel>
          <ProductTotals rows={keluar} />
        </>
      )}
      {masuk.length > 0 && (
        <>
          <GroupLabel aside={`${masuk.length} kode`}>Kembali dari retur</GroupLabel>
          <ProductTotals rows={masuk} />
        </>
      )}
      {keluar.length === 0 && masuk.length === 0 && <EmptyState message="Belum ada data stok" />}
    </div>
  );
}
