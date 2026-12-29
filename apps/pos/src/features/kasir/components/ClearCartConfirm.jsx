import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";

export default function ClearCartConfirm({ itemCount, hasExchange = false, onClose, onConfirm }) {
  useBackButtonClose(true, onClose);

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-skin-card w-full border-t-2 md:border-2 border-skin-bdr shadow-2xl px-6 py-6">
        <h3 className="text-2xl text-skin-text mb-2">Kosongkan Pesanan?</h3>
        <p className="text-base text-skin-text2 mb-6 leading-relaxed">
          {itemCount} jenis barang di keranjang akan dihapus semua.
          {hasExchange && " Potongan Tukar Tambah ikut dibatalkan."} Tindakan ini{" "}
          <strong className="text-skin-text">tidak bisa dibatalkan</strong>.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className="flex-1 py-5 bg-red-500 text-white text-base tracking-[0.12em] uppercase hover:bg-red-600 transition font-semibold"
          >
            Ya, Kosongkan
          </button>
          <button
            onClick={onClose}
            className="px-6 py-5 border-2 border-skin-bdr text-base text-skin-text2 uppercase hover:border-skin-text transition"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
