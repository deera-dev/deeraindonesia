import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
// Saran admin (November 2026): "setiap ganti dari dan ke nya kalau
// valuenya sudah ada dan mau diubah lagi, ada dialognya dulu" — dropdown
// lokasi gampang ke-klik tidak sengaja (apalagi di HP), bisa diam2 ganti
// lokasi padahal barang sudah dipilih. Dipakai dari TransferForm.jsx,
// bukan window.confirm (lihat CLAUDE.md §13).
export default function LocationChangeConfirmModal({
  title,
  description,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useBackButtonClose(true, onCancel);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
      <div className="absolute inset-0" onClick={onCancel} />

      <div className="relative bg-aurum-surface w-full max-w-sm mx-auto border-2 border-aurum-border shadow-2xl overflow-hidden">
        <div className="bg-aurum-surface-raised px-4 py-3 flex items-center justify-between">
          <span className="text-sm text-aurum-text font-semibold">{title}</span>
          <button
            aria-label="Tutup"
            onClick={onCancel}
            className="text-aurum-text-muted hover:text-aurum-text transition text-xl"
          >
            ✕
          </button>
        </div>

        <div className="p-5">
          <p className="text-sm text-aurum-text leading-relaxed mb-4">{description}</p>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onCancel}
              className="py-3 text-sm font-semibold text-aurum-text-muted border border-aurum-border hover:text-aurum-text hover:border-aurum-text transition"
            >
              Batal
            </button>
            <button
              onClick={onConfirm}
              className="py-3 text-sm font-semibold text-white bg-aurum-accent hover:bg-aurum-accent-hover transition"
            >
              Ya, Ganti
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
