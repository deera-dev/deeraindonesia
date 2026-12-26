import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import type { Pengiriman } from "../schema";

export default function DeleteConfirmModal({
  pengiriman,
  onConfirm,
  onCancel,
  loading,
}: {
  pengiriman: Pengiriman | null;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}) {
  useBackButtonClose(!!pengiriman, onCancel);
  if (!pengiriman) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
      <div className="absolute inset-0" onClick={onCancel} />

      <div className="relative bg-aurum-surface w-full max-w-sm mx-auto border-2 border-aurum-border shadow-2xl overflow-hidden">
        <div className="bg-aurum-surface-raised px-4 py-3 flex items-center justify-between">
          <span className="text-sm text-aurum-text font-semibold">Hapus Pengiriman</span>
          <button
            aria-label="Tutup"
            onClick={onCancel}
            className="text-aurum-text-muted hover:text-aurum-text transition text-xl"
          >
            ✕
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-2xl flex-shrink-0 bg-aurum-danger-soft text-aurum-danger">
              🗑
            </div>
            <div>
              <p className="font-mono font-bold text-aurum-accent text-base">
                {pengiriman.pengiriman_no}
              </p>
              <p className="text-xs text-aurum-text-muted">{pengiriman.nama_penerima}</p>
            </div>
          </div>

          <p className="text-sm text-aurum-text leading-relaxed mb-4">
            Data pengiriman ini akan dihapus permanen dan tidak dapat dibatalkan.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onCancel}
              disabled={loading}
              className="py-3 text-sm font-semibold text-aurum-text-muted border border-aurum-border hover:text-aurum-text hover:border-aurum-text transition disabled:opacity-40"
            >
              Batal
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="py-3 text-sm font-semibold text-white bg-aurum-danger hover:bg-aurum-danger/90 transition disabled:opacity-40"
            >
              {loading ? "Menghapus..." : "Hapus"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
