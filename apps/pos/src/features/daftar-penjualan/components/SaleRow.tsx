import { Badge, Button } from "@deera/shared/components/aurum";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { MoreHorizontal } from "lucide-react";
import type { LocalSale } from "../../../lib/db";
import type { SaleAction, SaleView } from "../schema";
import { saleJam, salePcs, saleTanggal } from "../utils";

export default function SaleRow({
  sale,
  view,
  onOpen,
  onStruk,
  onRetur,
  byDate,
  note,
}: {
  sale: LocalSale;
  view?: SaleView;
  onOpen: SaleAction;
  onStruk: SaleAction;
  onRetur?: SaleAction;
  byDate?: boolean;
  note?: string | null;
}) {
  const shown: SaleView = view ?? sale;
  const isRetur = sale.type === "retur";
  const canRetur = !!onRetur && !isRetur && salePcs(shown) > 0;

  return (
    <div className="bg-aurum-surface border border-transparent rounded-[22px]">
      <button
        type="button"
        onClick={() => onOpen(sale)}
        className="w-full text-left px-4 pt-3 pb-2 flex items-start justify-between gap-3"
      >
        <div className="min-w-0">
          <p className="text-base font-semibold text-aurum-text break-words">
            {byDate ? saleTanggal(sale.date) : sale.buyer_name || "Tanpa nama"}
          </p>
          <p className="text-sm text-aurum-text-muted">
            {saleJam(sale.created_at)} · {getMarketLabel(sale.location)} · {salePcs(shown)} pcs
          </p>
          {shown.retur_info && (
            <p className="text-sm text-aurum-warning">Diretur {shown.retur_info.pcs} pcs</p>
          )}
          {note && <p className="text-sm text-aurum-warning">{note}</p>}
        </div>
        <p
          className={`font-body text-lg font-semibold shrink-0 ${isRetur ? "text-aurum-warning" : "text-aurum-text"}`}
        >
          Rp {formatHarga(shown.total)}
        </p>
      </button>
      <div className="flex items-center gap-2 px-4 pb-3">
        {isRetur && <Badge status="warning">Retur</Badge>}
        {sale.status === "pending" && <Badge status="warning">Belum kirim</Badge>}
        {sale.status === "error" && <Badge status="danger">Gagal kirim</Badge>}
        {(sale.edit_history ?? []).length > 0 && <Badge status="neutral">Diubah</Badge>}
        <div className="ml-auto flex items-center gap-2">
          {canRetur && (
            <Button variant="outline" size="sm" onClick={() => onRetur?.(sale)}>
              Retur
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => onStruk(sale)}>
            Struk
          </Button>
          <button
            type="button"
            onClick={() => onOpen(sale)}
            aria-label="Aksi lain"
            className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text"
          >
            <MoreHorizontal size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
