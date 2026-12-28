import type { Transfer, TransferItem } from "@deera/shared/features/transfers/schema";
import { LOCATION_LABELS, LOCATIONS } from "@deera/shared/lib/marketDay";

const LOC_LABELS: Record<string, string | undefined> = LOCATION_LABELS;

function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const STATUS_CONFIG: Record<string, { label: string; dot: string; badge: string }> = {
  pending: {
    label: "Menunggu",
    dot: "bg-aurum-warning",
    badge: "text-aurum-warning bg-aurum-warning-soft border-aurum-warning/30",
  },
  approved: {
    label: "Disetujui",
    dot: "bg-aurum-success",
    badge: "text-aurum-success bg-aurum-success-soft border-aurum-success/30",
  },
  rejected: {
    label: "Ditolak",
    dot: "bg-aurum-danger",
    badge: "text-aurum-danger bg-aurum-danger-soft border-aurum-danger/30",
  },
};

export default function TransferCard({
  transfer,
  currentUser,
  onApprove,
  onReject,
  onDelete,
  onEdit,
  onSuratJalan,
  onDuplicate,
}: {
  transfer: Transfer;
  currentUser?: { email?: string | null } | null;
  onApprove: (t: Transfer) => void;
  onReject: (t: Transfer) => void;
  onDelete: (t: Transfer) => void;
  onEdit?: (t: Transfer) => void;
  onSuratJalan: (t: Transfer) => void;
  onDuplicate?: (t: Transfer) => void;
}) {
  const cfg = STATUS_CONFIG[transfer.status] ?? STATUS_CONFIG.pending!;
  const fromLabel = LOC_LABELS[transfer.from_location] ?? transfer.from_location;
  const toLabel = LOC_LABELS[transfer.to_location] ?? transfer.to_location;
  const totalQty = (transfer.items ?? []).reduce(
    (s: number, i: TransferItem) => s + (i.qty ?? 0),
    0,
  );
  const isPending = transfer.status === "pending";
  const canDuplicate =
    transfer.status === "approved" &&
    LOCATIONS.includes(transfer.from_location) &&
    LOCATIONS.includes(transfer.to_location);

  const isCreator = currentUser?.email === transfer.created_by;

  return (
    <div
      data-record={transfer.id}
      className="bg-aurum-surface border border-transparent overflow-hidden"
    >
      <div className="px-4 py-3 flex items-start justify-between gap-3 border-b border-aurum-border">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg.dot}`} />
            <span className="font-mono text-sm font-bold text-aurum-text">
              {transfer.transfer_no}
            </span>
            <span className={`text-xs px-2 py-0.5 border font-semibold tracking-wide ${cfg.badge}`}>
              {cfg.label}
            </span>
          </div>
          <p className="text-xs text-aurum-text-muted mt-1">
            {formatDateTime(transfer.created_at)}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0 text-sm">
          <span className="font-semibold text-aurum-text">{fromLabel}</span>
          <span className="text-aurum-accent font-bold">→</span>
          <span className="font-semibold text-aurum-text">{toLabel}</span>
        </div>
      </div>

      <div className="px-4 py-2.5 space-y-1">
        {(transfer.items ?? []).slice(0, 4).map((item: TransferItem, idx: number) => (
          <div key={idx} className="flex justify-between items-center text-sm">
            <span className="text-aurum-text">
              <span className="font-semibold">{item.kode}</span> {item.size}
              {item.warna && <span className="text-aurum-text-muted"> · {item.warna}</span>}
            </span>
            <span className="text-aurum-text font-bold">{item.qty} pcs</span>
          </div>
        ))}
        {(transfer.items ?? []).length > 4 && (
          <p className="text-xs text-aurum-text-muted/70">
            + {transfer.items.length - 4} item lainnya
          </p>
        )}
        <div className="flex justify-between items-center pt-1 border-t border-aurum-border mt-1">
          <span className="text-xs text-aurum-text-muted/70 tracking-wide">Total</span>
          <span className="font-bold text-aurum-text">{totalQty} pcs</span>
        </div>
      </div>

      {transfer.notes && (
        <div className="px-4 pb-2.5">
          <p className="text-xs text-aurum-text-muted italic">{transfer.notes}</p>
        </div>
      )}

      {transfer.status === "approved" && transfer.approved_by && (
        <div className="px-4 pb-2.5">
          <p className="text-xs text-aurum-success">
            ✓ Disetujui oleh <span>{transfer.approved_by.replace("@deera.id", "")}</span> ·{" "}
            {formatDateTime(transfer.approved_at)}
          </p>
        </div>
      )}

      <div className="border-t border-aurum-border px-4 py-2.5 flex items-center gap-3">
        <button
          onClick={() => onSuratJalan(transfer)}
          className="text-xs text-aurum-text-muted hover:text-aurum-accent transition font-medium tracking-wide flex items-center gap-1"
        >
          Surat Jalan
        </button>

        {isPending && (
          <>
            <span className="text-aurum-border">|</span>

            <button
              onClick={() => onApprove(transfer)}
              className="text-xs text-aurum-success hover:text-aurum-success transition font-medium tracking-wide"
            >
              ✓ Approve
            </button>

            {!isCreator && (
              <>
                <span className="text-aurum-border">|</span>

                <button
                  onClick={() => onReject(transfer)}
                  className="text-xs text-aurum-danger hover:text-aurum-danger transition font-medium tracking-wide"
                >
                  ✗ Tolak
                </button>
              </>
            )}

            <span className="text-aurum-border">|</span>

            <button
              onClick={() => onEdit?.(transfer)}
              className="text-xs text-aurum-accent hover:text-aurum-accent transition font-medium tracking-wide"
            >
              Edit
            </button>
          </>
        )}

        {canDuplicate && (
          <>
            <span className="text-aurum-border">|</span>
            <button
              onClick={() => onDuplicate?.(transfer)}
              className="text-xs text-aurum-accent hover:text-aurum-accent transition font-medium tracking-wide flex items-center gap-1"
              title="Buat transfer baru dengan arah dibalik, qty otomatis disesuaikan stok saat ini"
            >
              ⇄ Salin &amp; Balik
            </button>
          </>
        )}

        <button
          onClick={() => onDelete(transfer)}
          className="ml-auto text-aurum-text-muted/70 hover:text-aurum-danger transition text-base"
          title="Hapus transfer"
        >
          🗑
        </button>
      </div>
    </div>
  );
}
