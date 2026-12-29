import { useState } from "react";
import { Button } from "./Button";
import { Modal } from "./Modal";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  confirmText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "Batal",
  danger = false,
  loading = false,
  confirmText,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState("");
  const locked = confirmText !== undefined && typed.trim() !== confirmText;
  const close = () => {
    setTyped("");
    onCancel();
  };

  return (
    <Modal
      open={open}
      title={title}
      closeOnBack
      onClose={close}
      footer={
        <div className="flex gap-2 w-full">
          <Button variant="outline" onClick={close} disabled={loading} className="flex-1">
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            onClick={onConfirm}
            loading={loading}
            disabled={locked}
            className="flex-1"
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="font-body text-base text-aurum-text">{message}</p>
      {confirmText !== undefined && (
        <label className="block mt-4 font-body text-sm text-aurum-text-muted">
          Ketik <strong className="text-aurum-text">{confirmText}</strong> untuk melanjutkan
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className="mt-2 w-full h-11 px-3 rounded-lg border border-aurum-border bg-aurum-surface text-base text-aurum-text focus:outline-none focus:border-aurum-accent"
          />
        </label>
      )}
    </Modal>
  );
}
