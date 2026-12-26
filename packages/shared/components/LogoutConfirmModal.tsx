// Saran admin (November 2026): "Tambahkan popup konfirmasi logout ketika
// button keluar dipencet" — sebelumnya tombol Keluar di admin & pos langsung
// signOut() tanpa konfirmasi, rawan ke-klik tidak sengaja. Dipakai bareng
// oleh apps/admin & apps/pos (bukan window.confirm, lihat CLAUDE.md §13).
import { useBackButtonClose } from "../hooks/useBackButtonClose";

export default function LogoutConfirmModal({
  open,
  onConfirm,
  onCancel,
  loading,
}: {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  useBackButtonClose(!!open, onCancel);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
      <div className="absolute inset-0" onClick={onCancel} />

      <div className="relative bg-aurum-surface w-full max-w-sm mx-auto border-2 border-aurum-border shadow-2xl overflow-hidden">
        <div className="bg-aurum-surface-raised px-4 py-3 flex items-center justify-between">
          <span className="text-sm text-aurum-text font-semibold">Keluar dari Akun?</span>
          <button
            onClick={onCancel}
            aria-label="Tutup"
            className="text-aurum-text-muted hover:text-aurum-text transition text-xl"
          >
            ✕
          </button>
        </div>

        <div className="p-5">
          <p className="text-sm text-aurum-text leading-relaxed mb-4">
            Kamu akan keluar dari akun ini dan diarahkan kembali ke halaman login.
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
              {loading ? "Keluar..." : "Ya, Keluar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
