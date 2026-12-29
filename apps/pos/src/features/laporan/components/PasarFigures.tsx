import { Figure, GroupLabel } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import type { PasarSummary } from "../utils";
import ProductTotals from "./ProductTotals";

export default function PasarFigures({ summary }: { summary: PasarSummary }) {
  const { omset, pcs, transaksi, totalRetur, returCount, topProds } = summary;
  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Figure
          label="Omset"
          value={`Rp ${formatHarga(omset) || "0"}`}
          note={`${transaksi} transaksi`}
          highlight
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
        <>
          <GroupLabel>Paling laku</GroupLabel>
          <ProductTotals rows={topProds} />
        </>
      )}
    </div>
  );
}
