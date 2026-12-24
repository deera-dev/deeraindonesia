import type { ReactNode } from "react";

interface ModalProps {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}

export function Modal({ title, onClose, children, maxWidth = "md:max-w-lg" }: ModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0 hidden md:block" onClick={onClose} />
      <div
        className={`relative bg-aurum-surface w-full h-full md:h-auto ${maxWidth} md:border-2 border-aurum-border shadow-xl flex flex-col md:max-h-[90dvh]`}
      >
        <div className="shrink-0 flex items-center justify-between px-4 py-4 border-b border-aurum-border">
          <h2 className="font-body text-sm tracking-[0.2em] uppercase text-aurum-text truncate pr-2">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="shrink-0 text-aurum-text-muted hover:text-aurum-danger text-2xl leading-none transition"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ModalFooter({
  onCancel,
  saving,
  saveLabel = "Simpan",
}: {
  onCancel: () => void;
  saving: boolean;
  saveLabel?: string;
}) {
  return (
    <div className="shrink-0 border-t border-aurum-border px-4 pt-3 pb-4 flex gap-2">
      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className="flex-1 py-3 font-body text-sm tracking-[0.18em] uppercase border-2 border-aurum-border text-aurum-text disabled:opacity-50 transition"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={saving}
        className="flex-1 py-3 font-body text-sm tracking-[0.18em] uppercase text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
      >
        {saving ? "Menyimpan..." : saveLabel}
      </button>
    </div>
  );
}
