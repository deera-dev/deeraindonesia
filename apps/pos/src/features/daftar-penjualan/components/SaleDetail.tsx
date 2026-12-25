import { Badge, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import {
  FileText,
  type LucideIcon,
  Pencil,
  Printer,
  Send,
  Trash2,
  Undo2,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import type { LocalSale } from "../../../lib/db";
import {
  effectiveQty,
  formatSaleLocationBreakdown,
  formatTime,
} from "../../../shared/lib/salesUtils";
import type { SaleAction, SaleView } from "../schema";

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

function Action({
  icon: Icon,
  label,
  onClick,
  danger,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[64px] flex flex-col items-center justify-center gap-1 rounded-xl border border-aurum-border text-sm font-semibold transition ${
        danger
          ? "text-aurum-danger hover:border-aurum-danger/40 hover:bg-aurum-danger-soft"
          : "text-aurum-text hover:border-aurum-accent hover:text-aurum-accent"
      }`}
    >
      <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
      {label}
    </button>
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

  return (
    <Modal open title={isRetur ? "Detail Retur" : "Detail Transaksi"} onClose={onClose}>
      <div className="space-y-5 font-body">
        <div className="flex flex-wrap gap-2">
          {isRetur && <Badge status="warning">Retur</Badge>}
          {sale.status === "pending" && <Badge status="warning">Belum terkirim</Badge>}
          {sale.status === "error" && <Badge status="danger">Gagal kirim</Badge>}
          {sale.status === "synced" && <Badge status="success">Tersimpan di server</Badge>}
        </div>

        <div className="space-y-2">
          <Row label="Waktu">{formatTime(sale.created_at)}</Row>
          <Row label="Pembeli">{sale.buyer_name || "Tanpa nama"}</Row>
          {sale.buyer_hp && <Row label="No HP">{sale.buyer_hp}</Row>}
          <Row label="Kasir">{sale.created_by_name ?? "—"}</Row>
          <Row label="Lokasi">{getMarketLabel(sale.location)}</Row>
          {breakdown && <Row label="Ambil dari">{breakdown}</Row>}
        </div>

        <div className="space-y-2">
          {(shown.items ?? []).map((item, idx) => {
            const qty = effectiveQty(item);
            return (
              <div key={idx} className="border border-aurum-border rounded-lg px-3 py-2">
                <div className="flex justify-between gap-2 text-sm font-semibold text-aurum-text">
                  <span>
                    {item.kode} · {item.size}
                  </span>
                  <span>Rp {formatHarga((item.harga as number) * qty)}</span>
                </div>
                <p className="text-sm text-aurum-text-muted">
                  {qty} pcs × Rp {formatHarga(item.harga)}
                </p>
                {Array.isArray(item.warna) && item.warna.length > 0 && (
                  <p className="text-sm text-aurum-text-muted">
                    {item.warna.map((w) => `${w.nama ?? ""} ${w.qty}`).join(" · ")}
                  </p>
                )}
              </div>
            );
          })}
          {shown.retur_info && (
            <p className="text-sm text-aurum-warning">
              Sudah diretur {shown.retur_info.pcs} pcs · Rp {formatHarga(shown.retur_info.total)},
              sudah dipotong dari total.
            </p>
          )}
        </div>

        <div className="border-t border-aurum-border pt-3 space-y-1.5">
          {(sale.discount ?? 0) > 0 && (
            <>
              <Row label="Subtotal">
                Rp {formatHarga((shown.total as number) + (sale.discount as number))}
              </Row>
              <Row label="Diskon">− Rp {formatHarga(sale.discount)}</Row>
            </>
          )}
          <div className="flex justify-between items-baseline">
            <span className="text-base text-aurum-text">{isRetur ? "Total retur" : "Total"}</span>
            <span className="text-2xl font-semibold text-aurum-text">
              Rp {formatHarga(shown.total)}
            </span>
          </div>
        </div>

        {(sale.edit_history ?? []).length > 0 && (
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-aurum-text">Riwayat ubah</p>
            {(sale.edit_history ?? []).map((h, i) => (
              <p key={i} className="text-sm text-aurum-text-muted">
                {formatTime(h.at as string)} · {h.by} · {h.note}
              </p>
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <Action icon={Printer} label="Struk" onClick={run(actions.onStruk)} />
          {!isRetur && actions.onFoto && (
            <Action icon={Send} label="Kirim Foto" onClick={run(actions.onFoto)} />
          )}
          {!isRetur && actions.onSuratJalan && (
            <Action icon={FileText} label="Surat Jalan" onClick={run(actions.onSuratJalan)} />
          )}
          {!isRetur && actions.onRetur && (
            <Action icon={Undo2} label="Retur" onClick={run(actions.onRetur)} />
          )}
          {!isRetur && actions.onEdit && (
            <Action icon={Pencil} label="Ubah" onClick={run(actions.onEdit)} />
          )}
          {actions.onBuyer && sale.buyer_name && (
            <Action icon={UserRound} label="Riwayat Pembeli" onClick={run(actions.onBuyer)} />
          )}
          {actions.onDelete && (
            <Action icon={Trash2} label="Hapus" onClick={run(actions.onDelete)} danger />
          )}
        </div>
      </div>
    </Modal>
  );
}
