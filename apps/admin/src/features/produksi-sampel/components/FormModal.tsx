import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import type { ReactNode } from "react";

export default function FormModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useBackButtonClose(true, onClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[92dvh] flex flex-col border border-aurum-border shadow-xl">
        <div className="shrink-0 flex items-center justify-between px-4 py-4 border-b border-aurum-border">
          <h2 className="font-body text-sm text-aurum-text">{title}</h2>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-xl leading-none transition"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}
