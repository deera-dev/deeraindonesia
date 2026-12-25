import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import type { KodeGroup } from "../schema";

export default function ConfirmGroupDoneModal({
  group,
  busy,
  onConfirm,
  onClose,
}: {
  group: KodeGroup;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);

  return (
    <div className="fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={busy ? undefined : onClose} />
      <div className="relative bg-aurum-surface w-full max-w-sm flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="shrink-0 flex items-center justify-between px-4 py-4 border-b border-aurum-border">
          <h2 className="font-body text-sm text-aurum-text">Tandai Selesai Semua</h2>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            disabled={busy}
            className="text-aurum-text-muted hover:text-aurum-text text-xl leading-none transition"
          >
            ×
          </button>
        </div>
        <div className="p-4 space-y-2">
          <p className="text-sm text-aurum-text">
            {group.kode} — {group.nama}
          </p>
          <p className="text-xs text-aurum-text-muted">
            {group.cards.length} kartu ({group.totalQty} pcs) langsung dipindah ke Selesai tanpa
            scan. Pakai ini untuk kartu yang barangnya sudah jadi.
          </p>
        </div>
        <div className="shrink-0 border-t border-aurum-border p-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 py-3 font-body text-sm border-2 border-aurum-border text-aurum-text disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="flex-1 py-3 font-body text-sm text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover disabled:opacity-50"
          >
            {busy ? "Menyimpan..." : "Ya, Selesai"}
          </button>
        </div>
      </div>
    </div>
  );
}
