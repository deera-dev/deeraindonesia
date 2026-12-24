import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";

export default function ClearCartConfirm({
  itemCount,
  onClose,
  onConfirm,
}: {
  itemCount: number;
  onClose: () => void;
  onConfirm: () => void;
}) {
  useBackButtonClose(true, onClose);

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full border-t-2 md:border-2 border-aurum-border shadow-2xl px-6 py-6">
        <h3 className="text-2xl text-aurum-text mb-2">Kosongkan Pesanan?</h3>
        <p className="text-base text-aurum-text mb-6 leading-relaxed">
          {itemCount} jenis barang di keranjang akan dihapus semua. Tindakan ini{" "}
          <strong className="text-aurum-text">tidak bisa dibatalkan</strong>.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className="flex-1 py-5 bg-aurum-danger text-white text-base tracking-[0.12em] uppercase hover:bg-aurum-danger/90 transition font-semibold"
          >
            Ya, Kosongkan
          </button>
          <button
            onClick={onClose}
            className="px-6 py-5 border-2 border-aurum-border text-base text-aurum-text uppercase hover:border-aurum-text transition"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
