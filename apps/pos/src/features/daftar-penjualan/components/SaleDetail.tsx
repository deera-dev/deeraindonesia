import { Badge, Button, choiceChipClass, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import type { ReactNode } from "react";
import type { LocalSale } from "../../../lib/db";
import { returGroupOf } from "../../../shared/lib/returUtils";
import { formatSaleLocationBreakdown, formatTime } from "../../../shared/lib/salesUtils";
import { saleChangeText } from "../../penjualan";
import type { SaleAction, SaleView } from "../schema";
import SaleDetailItems from "./SaleDetailItems";

export interface SaleDetailActions {
  onStruk: SaleAction;
  onFoto?: SaleAction;
  onSuratJalan?: SaleAction;
  onRetur?: SaleAction;
  onEdit?: SaleAction;
  onDelete?: SaleAction;
  onBuyer?: SaleAction;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between items-baseline gap-4 text-sm">
      <span className="text-aurum-text-muted shrink-0">{label}</span>
      <span className="text-aurum-text text-right">{children}</span>
    </div>
  );
}

export default function SaleDetail({
  sale,
  view,
  onClose,
  ...actions
}: SaleDetailActions & { sale: LocalSale | null; view?: SaleView; onClose: () => void }) {
  useBackButtonClose(!!sale, onClose);
  if (!sale) return null;

  const shown: SaleView = view ?? sale;
  const isRetur = sale.type === "retur";
  const breakdown = formatSaleLocationBreakdown(sale);
  const run = (fn: SaleAction) => () => {
    onClose();
    fn(sale);
  };
  const more = [
    { label: "Kirim Foto", fn: isRetur ? undefined : actions.onFoto },
    { label: "Surat Jalan", fn: isRetur ? undefined : actions.onSuratJalan },
    { label: "Ubah", fn: isRetur ? undefined : actions.onEdit },
    { label: "Hapus", fn: actions.onDelete, danger: true },
  ].filter((a): a is { label: string; fn: SaleAction; danger?: boolean } => !!a.fn);

  return (
    <Modal
      open
      dock
      compact
      title={isRetur ? "Detail Retur" : "Detail Transaksi"}
      subtitle={`${formatTime(sale.created_at)} · ${getMarketLabel(sale.location)}`}
      onClose={onClose}
      footer={
        <>
          <div className="flex-1 min-w-0 font-body">
            <span className="block text-sm font-semibold text-aurum-text-muted">
              {isRetur ? "Total retur" : "Total"}
            </span>
            <span className="block text-[17px] font-extrabold leading-tight tabular-nums">
              Rp {formatHarga(shown.total) || "0"}
            </span>
          </div>
          {!isRetur && actions.onRetur && (
            <Button variant="outline" onClick={run(actions.onRetur)}>
              Retur
            </Button>
          )}
          <Button variant="highlight" onClick={run(actions.onStruk)}>
            Struk
          </Button>
        </>
      }
    >
      <div key={sale.id} className="space-y-3 font-body">
        <div className="flex items-center justify-between gap-3 min-h-11">
          <p className="min-w-0 text-base font-extrabold text-aurum-text break-words">
            {sale.buyer_name || "Tanpa nama"}
          </p>
          {actions.onBuyer && sale.buyer_name && (
            <button
              type="button"
              onClick={run(actions.onBuyer)}
              className="shrink-0 min-h-11 text-sm font-bold text-aurum-accent"
            >
              Riwayat belanja
            </button>
          )}
        </div>
        {more.length > 0 && (
          <div role="group" aria-label="Aksi lain" className="flex flex-wrap gap-1.5">
            {more.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={run(a.fn)}
                className={`${choiceChipClass(false)} !px-3 ${a.danger ? "!text-aurum-danger" : ""}`}
              >
                {a.label}
              </button>
            ))}
          </div>
        )}

        <SaleDetailItems items={shown.items ?? []} />
        {returGroupOf(sale) && (
          <p className="text-sm text-aurum-text-muted">
            Bagian dari retur gabungan. Struknya memuat semua barang yang diretur.
          </p>
        )}
        {shown.retur_info && (
          <p className="text-sm text-aurum-warning">
            Diretur {shown.retur_info.pcs} pcs · Rp {formatHarga(shown.retur_info.total)}
          </p>
        )}

        <div className="border-t border-aurum-border pt-3 space-y-2">
          {(sale.discount ?? 0) > 0 && (
            <>
              <Row label="Subtotal">
                Rp {formatHarga((shown.total as number) + (sale.discount as number))}
              </Row>
              <Row label="Diskon">− Rp {formatHarga(sale.discount)}</Row>
            </>
          )}
          {sale.buyer_hp && <Row label="No HP">{sale.buyer_hp}</Row>}
          <Row label="Kasir">{sale.created_by_name ?? "—"}</Row>
          {breakdown && <Row label="Ambil dari">{breakdown}</Row>}
          <div className="flex flex-wrap gap-2 pt-1">
            {isRetur && <Badge status="warning">Retur</Badge>}
            {sale.status === "pending" && <Badge status="warning">Belum kirim</Badge>}
            {sale.status === "error" && <Badge status="danger">Gagal kirim</Badge>}
            {sale.status === "synced" && <Badge status="success">Tersimpan di server</Badge>}
          </div>
        </div>

        {(sale.edit_history ?? []).length > 0 && (
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-aurum-text">Riwayat ubah</p>
            {(sale.edit_history ?? []).map((h, i) => (
              <div key={i} className="text-sm text-aurum-text-muted break-words">
                <p>{[formatTime(h.at), h.by, h.note].filter(Boolean).join(" · ")}</p>
                {(h.changes ?? []).map((change, j) => (
                  <p key={j} className="pl-3 text-aurum-text">
                    {saleChangeText(change)}
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
