import { Button, ConfirmDialog, Modal } from "@deera/shared/components/aurum";
import type { Transfer } from "@deera/shared/features/transfers/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useState } from "react";

export type ConfirmType = "reject" | "delete";

export default function ConfirmModal({
  type,
  transfer,
  onConfirm,
  onCancel,
  loading = false,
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

  if (type === "delete") {
    return (
      <ConfirmDialog
        open
        danger
        title={`Hapus ${transfer.transfer_no}?`}
        message="Transfer ini dihapus permanen dan tidak bisa dibatalkan."
        confirmLabel="Hapus"
        loading={loading}
        onConfirm={() => onConfirm()}
        onCancel={onCancel}
      />
    );
  }

  return (
    <Modal
      open
      compact
      title={`Tolak ${transfer.transfer_no}?`}
      subtitle="Stok tidak berubah."
      onClose={onCancel}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onCancel} disabled={loading}>
            Batal
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={() => onConfirm({ reason })}
            loading={loading}
          >
            Tolak
          </Button>
        </>
      }
    >
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        aria-label="Alasan penolakan"
        placeholder="Alasan penolakan (opsional)"
        rows={3}
        className="w-full px-4 py-3 rounded-2xl border border-transparent bg-aurum-surface-raised font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent resize-none"
      />
    </Modal>
  );
}
