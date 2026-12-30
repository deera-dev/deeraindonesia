import { Figure, GroupLabel } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import type { PasarSummary } from "../utils";
import ProductTotals from "./ProductTotals";

export default function PasarFigures({
  summary,
  split = false,
}: {
  summary: PasarSummary;
  /** Figures beside the best sellers, where the whole page width is free. */
  split?: boolean;
}) {
  const { omset, pcs, transaksi, totalRetur, returCount, topProds } = summary;
  return (
    <div
      className={
        split
          ? "lg:grid lg:grid-cols-[minmax(230px,1fr)_minmax(0,3.4fr)] lg:gap-4 lg:items-start"
          : undefined
      }
    >
      <div className={`grid grid-cols-1 gap-2 sm:grid-cols-2 ${split ? "lg:!grid-cols-1" : ""}`}>
        <Figure
          label="Omset"
          value={`Rp ${formatHarga(omset) || "0"}`}
          note={`${transaksi} transaksi`}
        />
        <Figure
          label="Barang"
          value={`${pcs} pcs`}
          note={
            returCount > 0
              ? `${returCount} retur, Rp ${formatHarga(totalRetur) || "0"}`
              : "Tidak ada retur"
          }
        />
      </div>
      {topProds.length > 0 && (
        <div className={`contents ${split ? "lg:block lg:-mt-3" : ""}`}>
          <GroupLabel>Paling laku</GroupLabel>
          <ProductTotals rows={topProds} />
        </div>
      )}
    </div>
  );
}
