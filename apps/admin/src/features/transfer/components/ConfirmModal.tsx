import type { Transfer, TransferItem } from "@deera/shared/features/transfers/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { type ReactNode, useState } from "react";

const LOC_LABELS: Record<string, string | undefined> = LOCATION_LABELS;

export type ConfirmType = "approve" | "reject" | "delete" | "surat_jalan";

interface ConfirmConfig {
  title: string;
  icon: string;
  iconBg: string;
  headerBg: string;
  headerText: string;
  confirmText: string;
  confirmCls: string;
  cancelText: string;
  desc: (t: Transfer) => ReactNode;
  hasReason?: boolean;
}

const sumQty = (s: number, i: TransferItem) => s + i.qty;

function formatDate(iso: string | null | undefined) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const CONFIG: Record<ConfirmType, ConfirmConfig> = {
  approve: {
    title: "Konfirmasi",
    icon: "✓",
    iconBg: "bg-aurum-success-soft text-aurum-success",
    headerBg: "bg-aurum-success",
    headerText: "text-white",
    confirmText: "Setuju",
    confirmCls: "bg-aurum-success hover:bg-aurum-success/90 text-white",
    cancelText: "Batal",
    desc: (t: Transfer) => {
      const totalQty = (t.items ?? []).reduce(sumQty, 0);
      return (
        <>
          Stok akan <strong>dipindah sekarang</strong> dari{" "}
          <strong>{LOC_LABELS[t.from_location]}</strong> ke{" "}
          <strong>{LOC_LABELS[t.to_location]}</strong>. Total <strong>{totalQty} pcs</strong>. Aksi
          ini tidak bisa dibatalkan.
        </>
      );
    },
  },
  reject: {
    title: "Konfirmasi",
    icon: "✗",
    iconBg: "bg-aurum-danger-soft text-aurum-danger",
    headerBg: "bg-aurum-danger",
    headerText: "text-white",
    confirmText: "Tolak",
    confirmCls: "bg-aurum-danger hover:bg-aurum-danger/90 text-white",
    cancelText: "Batal",
    desc: (t: Transfer) => (
      <>
        Transfer <strong>{t.transfer_no}</strong> akan ditolak. Stok tidak berubah. Masukkan alasan
        penolakan (opsional):
      </>
    ),
    hasReason: true,
  },
  delete: {
    title: "Hapus Transfer",
    icon: "🗑",
    iconBg: "bg-aurum-danger-soft text-aurum-danger",
    headerBg: "bg-aurum-surface-raised",
    headerText: "text-aurum-text",
    confirmText: "Hapus",
    confirmCls: "bg-aurum-danger hover:bg-aurum-danger/90 text-white",
    cancelText: "Batal",
    desc: () => `Transfer ini akan dihapus permanen dan tidak dapat dibatalkan.`,
  },
  surat_jalan: {
    title: "Buat Surat Jalan",
    icon: "📄",
    iconBg: "bg-aurum-accent-soft text-aurum-accent",
    headerBg: "bg-aurum-surface-raised",
    headerText: "text-aurum-text",
    confirmText: "Simpan",
    confirmCls: "bg-aurum-accent hover:bg-aurum-accent-hover text-aurum-on-accent",
    cancelText: "Ubah",
    desc: (t: Transfer) => {
      const totalQty = (t.items ?? []).reduce(sumQty, 0);
      const items = t.items ?? [];
      return (
        <>
          Dari <strong>{LOC_LABELS[t.from_location]}</strong> ke{" "}
          <strong>{LOC_LABELS[t.to_location]}</strong>.
          <br />
          Total <strong>{totalQty} pcs</strong>.
          <br />
          <br />
          {items.slice(0, 5).map((i: TransferItem, idx: number) => (
            <span key={`${i.kode}-${i.size}-${i.warna}-${idx}`}>
              {idx > 0 && <br />}
              {`${i.kode} ${i.size}${i.warna ? ` (${i.warna})` : ""}: ${i.qty} pcs`}
            </span>
          ))}
          {items.length > 5 && (
            <>
              <br />+ {items.length - 5} item lainnya
            </>
          )}
        </>
      );
    },
  },
};

export default function ConfirmModal({
  type,
  transfer,
  onConfirm,
  onCancel,
  loading,
}: {
  type: ConfirmType | null;
  transfer: Transfer | null;
  onConfirm: (opts?: { reason: string }) => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  const [reason, setReason] = useState("");

  useBackButtonClose(!!(transfer && type), onCancel);

  if (!transfer || !type) return null;
  const cfg = CONFIG[type];
  if (!cfg) return null;

  const totalQty = (transfer.items ?? []).reduce(sumQty, 0);

  function handleConfirm() {
    if (cfg.hasReason) {
      onConfirm({ reason });
    } else {
      onConfirm();
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
      <div className="absolute inset-0" onClick={onCancel} />

      <div className="relative bg-aurum-surface w-full max-w-sm mx-auto border-2 border-aurum-border shadow-2xl overflow-hidden">
        <div className={`${cfg.headerBg} px-4 py-3 flex items-center justify-between`}>
          <span className={`text-sm font-semibold ${cfg.headerText}`}>{cfg.title}</span>
          <button
            aria-label="Tutup"
            onClick={onCancel}
            className={`${cfg.headerText} opacity-60 hover:opacity-100 transition text-xl`}
          >
            ✕
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-3 mb-4">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl flex-shrink-0 ${cfg.iconBg}`}
            >
              {cfg.icon}
            </div>
            <div>
              <p className="font-mono font-bold text-aurum-accent text-base">
                {transfer.transfer_no}
              </p>
              <p className="text-xs text-aurum-text-muted">{formatDate(transfer.created_at)}</p>
            </div>
          </div>

          <p className="text-sm text-aurum-text leading-relaxed mb-4">{cfg.desc(transfer)}</p>

          {(type === "approve" || type === "surat_jalan") && (
            <div className="bg-aurum-surface-raised border border-aurum-border px-4 py-3 flex items-center justify-between mb-4 text-sm">
              <span className="font-semibold text-aurum-text">
                {LOC_LABELS[transfer.from_location]}
              </span>
              <span className="text-aurum-accent font-bold text-lg">→</span>
              <span className="font-semibold text-aurum-text">
                {LOC_LABELS[transfer.to_location]}
              </span>
              <span className="text-aurum-text-muted text-xs ml-2">{totalQty} pcs</span>
            </div>
          )}

          {cfg.hasReason && (
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Alasan penolakan (opsional)..."
              rows={3}
              className="w-full bg-aurum-bg border border-aurum-border px-3 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition resize-none mb-4"
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onCancel}
              disabled={loading}
              className="py-3 text-sm font-semibold text-aurum-text-muted border border-aurum-border hover:text-aurum-text hover:border-aurum-text transition disabled:opacity-40"
            >
              {cfg.cancelText}
            </button>
            <button
              onClick={handleConfirm}
              disabled={loading}
              className={`py-3 text-sm font-semibold transition disabled:opacity-40 ${cfg.confirmCls}`}
            >
              {loading ? "Memproses..." : cfg.confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
