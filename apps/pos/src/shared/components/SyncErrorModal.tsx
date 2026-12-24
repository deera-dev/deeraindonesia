import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { errorHint } from "@deera/shared/lib/friendlyError";

export default function SyncErrorModal({
  error,
  onClose,
  onRetry,
  retrying,
}: {
  error: string | null;
  onClose: () => void;
  onRetry: () => void;
  retrying: boolean;
}) {
  useBackButtonClose(true, onClose);

  return (
    <div className="fixed inset-0 z-50 flex md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0 hidden md:block" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full h-full md:h-auto md:max-w-sm md:border-2 border-aurum-border shadow-2xl px-6 py-6">
        <h3 className="text-2xl text-aurum-text mb-2">Sync Gagal</h3>
        <p className="text-base text-aurum-text mb-2 leading-relaxed">
          Transaksi <strong className="text-aurum-text">tetap tersimpan</strong> di perangkat dan
          akan otomatis sync saat koneksi pulih.
        </p>

        {error && (
          <p className="text-sm text-aurum-danger bg-aurum-danger-soft border border-aurum-danger/40 px-3 py-2 mt-3 mb-3">
            {errorHint(error)}
          </p>
        )}

        <p className="text-base text-aurum-text mb-6 leading-relaxed">
          Pastikan koneksi internet stabil, lalu tekan <strong>Coba Lagi</strong>.
        </p>

        <div className="flex gap-3">
          <button
            onClick={onRetry}
            disabled={retrying}
            className="flex-1 py-5 bg-aurum-accent text-aurum-on-accent text-base tracking-[0.12em] uppercase hover:bg-aurum-accent-hover transition disabled:opacity-40 font-semibold"
          >
            {retrying ? "Mencoba..." : "Coba Lagi"}
          </button>
          <button
            onClick={onClose}
            className="px-6 py-5 border-2 border-aurum-border text-base text-aurum-text uppercase hover:border-aurum-text transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
