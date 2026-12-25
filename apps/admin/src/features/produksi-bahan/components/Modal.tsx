import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import type { ReactNode } from "react";

export default function Modal({
  title,
  onClose,
  children,
}: {
  title: ReactNode;
  onClose: () => void;
  children?: ReactNode;
}) {
  useBackButtonClose(true, onClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <h2 className="font-body text-sm text-aurum-text">{title}</h2>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text transition text-xl leading-none"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
