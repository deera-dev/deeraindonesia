import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { Printer } from "lucide-react";
import type { LocalSale } from "../../../lib/db";
import { returGroupOf } from "../../../shared/lib/returUtils";
import type { SaleAction, SaleView } from "../schema";
import { saleCodes, saleJam, salePcs, saleTanggal } from "../utils";

export default function SaleRow({
  sale,
  view,
  photo,
  onOpen,
  onStruk,
  onRetur,
  byDate,
  note,
}: {
  sale: LocalSale;
  view?: SaleView;
  photo?: string | null;
  onOpen: SaleAction;
  onStruk: SaleAction;
  onRetur?: SaleAction;
  byDate?: boolean;
  note?: string | null;
}) {
  const shown: SaleView = view ?? sale;
  const isRetur = sale.type === "retur";
  const canRetur = !!onRetur && !isRetur && salePcs(shown) > 0;
  const codes = saleCodes(sale);
  const flags = [
    isRetur && (returGroupOf(sale) ? "Retur gabungan" : "Retur"),
    sale.status === "pending" && "Belum kirim",
    shown.retur_info && `Diretur ${shown.retur_info.pcs} pcs`,
    note,
  ].filter(Boolean);

  return (
    <PhotoRow
      className="!p-2"
      photo={photo}
      badge={codes.length > 1 && `+${codes.length - 1}`}
      title={byDate ? saleTanggal(sale.date) : sale.buyer_name || "Tanpa nama"}
      note={(sale.edit_history ?? []).length > 0 && "Diubah"}
      onOpen={() => onOpen(sale)}
      action={
        <div className="flex flex-col items-end gap-0.5">
          <button
            type="button"
            onClick={() => onOpen(sale)}
            className={`px-1 font-body text-base font-extrabold leading-snug tabular-nums ${
              isRetur ? "text-aurum-warning" : "text-aurum-text"
            }`}
          >
            Rp {formatHarga(shown.total) || "0"}
          </button>
          <div className="flex items-center gap-1">
            {canRetur && (
              <Button
                variant="outline"
                size="sm"
                className="!text-sm"
                onClick={() => onRetur?.(sale)}
              >
                Retur
              </Button>
            )}
            <button
              type="button"
              onClick={() => onStruk(sale)}
              aria-label="Struk"
              className="w-11 h-11 flex items-center justify-center rounded-full bg-aurum-surface-raised text-aurum-text hover:text-aurum-accent"
            >
              <Printer size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      }
    >
      <RowMeta tone="strong" truncate>
        {codes.join(", ") || "Tanpa kode"}
      </RowMeta>
      <RowMeta truncate>
        {saleJam(sale.created_at)} · {salePcs(shown)} pcs · {getMarketLabel(sale.location)}
      </RowMeta>
      {sale.status === "error" && <RowMeta tone="danger">Gagal kirim</RowMeta>}
      {flags.length > 0 && <RowMeta tone="warning">{flags.join(", ")}</RowMeta>}
    </PhotoRow>
  );
}
