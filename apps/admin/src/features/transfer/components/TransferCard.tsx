import type { Transfer, TransferStatus } from "@deera/shared/features/transfers/schema";
import { LOCATION_LABELS, LOCATIONS } from "@deera/shared/lib/marketDay";

const LOC_LABELS = LOCATION_LABELS as Record<string, string>;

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

interface StatusConfigItem {
  label: string;
  dot: string;
  badge: string;
}

const STATUS_CONFIG: Record<TransferStatus, StatusConfigItem> = {
  pending: {
    label: "Menunggu",
    dot: "bg-amber-400",
    badge: "text-amber-700 bg-amber-50 border-amber-200",
  },
  approved: {
    label: "Disetujui",
    dot: "bg-green-500",
    badge: "text-green-700 bg-green-50 border-green-200",
  },
  rejected: {
    label: "Ditolak",
    dot: "bg-red-500",
    badge: "text-red-700 bg-red-50 border-red-200",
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
  onApprove: (transfer: Transfer) => void;
  onReject: (transfer: Transfer) => void;
  onDelete: (transfer: Transfer) => void;
  onEdit?: (transfer: Transfer) => void;
  onSuratJalan: (transfer: Transfer) => void;
  onDuplicate?: (transfer: Transfer) => void;
}) {
  const cfg = STATUS_CONFIG[transfer.status] ?? STATUS_CONFIG.pending;
  const fromLabel = LOC_LABELS[transfer.from_location] ?? transfer.from_location;
  const toLabel = LOC_LABELS[transfer.to_location] ?? transfer.to_location;
  const totalQty = (transfer.items ?? []).reduce((s, i) => s + (i.qty ?? 0), 0);
  const isPending = transfer.status === "pending";
  const canDuplicate =
    transfer.status === "approved" &&
    LOCATIONS.includes(transfer.from_location) &&
    LOCATIONS.includes(transfer.to_location);

  const isCreator = currentUser?.email === transfer.created_by;

  return (
    <div className="bg-skin-card border border-skin-bdr overflow-hidden">
      <div className="px-4 py-3 flex items-start justify-between gap-3 border-b border-skin-bdr-lt">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg.dot}`} />
            <span className="font-mono text-sm font-bold text-skin-text">
              {transfer.transfer_no}
            </span>
            <span className={`text-xs px-2 py-0.5 border font-semibold tracking-wide ${cfg.badge}`}>
              {cfg.label}
            </span>
          </div>
          <p className="text-xs text-skin-text3 mt-1">{formatDateTime(transfer.created_at)}</p>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0 text-sm">
          <span className="font-semibold text-skin-text">{fromLabel}</span>
          <span className="text-skin-accent-text font-bold">→</span>
          <span className="font-semibold text-skin-text">{toLabel}</span>
        </div>
      </div>

      <div className="px-4 py-2.5 space-y-1">
        {(transfer.items ?? []).slice(0, 4).map((item, idx) => (
          <div key={idx} className="flex justify-between uppercase items-center text-sm">
            <span className="text-skin-text2">
              <span className="font-semibold uppercase">{item.kode}</span> {item.size}
              {item.warna && <span className="text-skin-text3"> · {item.warna}</span>}
            </span>
            <span className="text-skin-text font-bold">{item.qty} pcs</span>
          </div>
        ))}
        {(transfer.items ?? []).length > 4 && (
          <p className="text-xs text-skin-text4">+ {transfer.items.length - 4} item lainnya</p>
        )}
        <div className="flex justify-between items-center pt-1 border-t border-skin-bdr-lt mt-1">
          <span className="text-xs text-skin-text4 uppercase tracking-wide">Total</span>
          <span className="font-bold text-skin-text">{totalQty} pcs</span>
        </div>
      </div>

      {transfer.notes && (
        <div className="px-4 pb-2.5">
          <p className="text-xs text-skin-text3 italic">{transfer.notes}</p>
        </div>
      )}

      {transfer.status === "approved" && transfer.approved_by && (
        <div className="px-4 pb-2.5">
          <p className="text-xs text-green-600">
            ✓ Disetujui oleh{" "}
            <span className="uppercase">{transfer.approved_by.replace("@deera.id", "")}</span> ·{" "}
            {formatDateTime(transfer.approved_at)}
          </p>
        </div>
      )}

      <div className="border-t border-skin-bdr-lt px-4 py-2.5 flex items-center gap-3">
        <button
          onClick={() => onSuratJalan(transfer)}
          className="text-xs text-skin-text3 hover:text-skin-accent-text transition font-medium tracking-wide uppercase flex items-center gap-1"
        >
          Surat Jalan
        </button>

        {isPending && (
          <>
            <span className="text-skin-bdr">|</span>

            <button
              onClick={() => onApprove(transfer)}
              className="text-xs text-green-600 hover:text-green-700 transition font-medium tracking-wide uppercase"
            >
              ✓ Approve
            </button>

            {!isCreator && (
              <>
                <span className="text-skin-bdr">|</span>

                <button
                  onClick={() => onReject(transfer)}
                  className="text-xs text-red-400 hover:text-red-600 transition font-medium tracking-wide uppercase"
                >
                  ✗ Tolak
                </button>
              </>
            )}

            <span className="text-skin-bdr">|</span>

            <button
              onClick={() => onEdit?.(transfer)}
              className="text-xs text-blue-400 hover:text-blue-600 transition font-medium tracking-wide uppercase"
            >
              Edit
            </button>
          </>
        )}

        {canDuplicate && (
          <>
            <span className="text-skin-bdr">|</span>
            <button
              onClick={() => onDuplicate?.(transfer)}
              className="text-xs text-skin-accent-text hover:text-skin-accent-text transition font-medium tracking-wide uppercase flex items-center gap-1"
              title="Buat transfer baru dengan arah dibalik, qty otomatis disesuaikan stok saat ini"
            >
              ⇄ Salin &amp; Balik
            </button>
          </>
        )}

        <button
          onClick={() => onDelete(transfer)}
          className="ml-auto text-skin-text4 hover:text-red-500 transition text-base"
          title="Hapus transfer"
        >
          🗑
        </button>
      </div>
    </div>
  );
}
