import { Button, Modal, RowMeta, StatusBadge } from "@deera/shared/components/aurum";
import type { Transfer } from "@deera/shared/features/transfers/schema";
import {
  canDuplicate,
  creatorName,
  formatShort,
  locLabel,
  returnLabel,
  transferSummary,
} from "../utils";
import TransferContents from "./TransferContents";

const STATUS = { pending: "menunggu", approved: "disetujui", rejected: "ditolak" } as const;

/** Shows every item, so nothing is approved unseen. */
export default function TransferDetail({
  transfer,
  isCreator,
  loading,
  onApprove,
  onReject,
  onSuratJalan,
  onDuplicate,
  onClose,
}: {
  transfer: Transfer;
  isCreator: boolean;
  loading: boolean;
  onApprove: () => void;
  onReject: () => void;
  onSuratJalan: () => void;
  onDuplicate: () => void;
  onClose: () => void;
}) {
  const { pcs, kodes } = transferSummary(transfer);
  const isPending = transfer.status === "pending";
  return (
    <Modal
      open
      dock
      compact
      closeOnBack
      title={`${locLabel(transfer.from_location)} → ${locLabel(transfer.to_location)}`}
      subtitle={`${pcs} pcs, ${kodes.length} kode`}
      onClose={onClose}
      footer={
        isPending ? (
          <div className="w-full space-y-2">
            <p className="text-center font-body text-sm font-semibold text-aurum-text-muted">
              Stok langsung dipindah dan tidak bisa dibatalkan.
            </p>
            <div className="flex gap-2">
              {!isCreator && (
                <Button variant="outline" onClick={onReject} disabled={loading}>
                  Tolak
                </Button>
              )}
              <Button variant="highlight" className="flex-1" onClick={onApprove} loading={loading}>
                Setujui {pcs} pcs
              </Button>
            </div>
          </div>
        ) : (
          <>
            {canDuplicate(transfer) && (
              <Button variant="outline" onClick={onDuplicate}>
                {returnLabel(transfer)}
              </Button>
            )}
            <Button className="flex-1" onClick={onSuratJalan}>
              Surat Jalan
            </Button>
          </>
        )
      }
    >
      <div className="pb-2 space-y-1">
        <StatusBadge status={STATUS[transfer.status]} />
        <RowMeta>
          {transfer.transfer_no}, dibuat {creatorName(transfer)}, {formatShort(transfer.created_at)}
        </RowMeta>
        {transfer.notes && <RowMeta tone="strong">{transfer.notes}</RowMeta>}
      </div>
      <TransferContents items={transfer.items} />
    </Modal>
  );
}
