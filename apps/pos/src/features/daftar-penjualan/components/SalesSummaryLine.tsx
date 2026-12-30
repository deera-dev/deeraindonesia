import { formatHarga } from "@deera/shared/lib/constants";
import type { LocalSale } from "../../../lib/db";
import { salesSummary } from "../utils";

export default function SalesSummaryLine({
  sales,
  found,
}: {
  sales: LocalSale[];
  /** Number of rows that match the search, or null when not searching. */
  found: number | null;
}) {
  const { count, pcs, omset, pending } = salesSummary(sales);
  return (
    <div className="py-2 font-body text-sm font-semibold text-aurum-text-muted">
      {found === null ? (
        <p className="flex items-baseline justify-between gap-3 lg:justify-start">
          <span>
            {count} transaksi · {pcs} pcs
          </span>
          <span className="text-base font-extrabold tabular-nums text-aurum-text">
            Rp {formatHarga(omset) || "0"}
          </span>
        </p>
      ) : (
        <p role="status">{found} transaksi cocok</p>
      )}
      {pending > 0 && (
        <p className="text-aurum-warning">
          {pending} transaksi belum terkirim, terkirim otomatis saat ada internet.
        </p>
      )}
    </div>
  );
}
