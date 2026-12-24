import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";

export default function DeleteConfirm({
  sale,
  onClose,
  onConfirm,
  deleting,
}: {
  sale: unknown;
  onClose: () => void;
  onConfirm: () => void;
  deleting: boolean;
}) {
  useBackButtonClose(!!sale, deleting ? undefined : onClose);

  if (!sale) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={deleting ? undefined : onClose} />
      <div className="relative bg-aurum-surface w-full border-t-2 md:border-2 border-aurum-border shadow-2xl px-6 py-6">
        <h3 className="text-2xl text-aurum-text mb-2">Hapus Transaksi?</h3>
        <p className="text-base text-aurum-text mb-6 leading-relaxed">
          Stok akan dikembalikan dan data transaksi dihapus permanen. Tindakan ini{" "}
          <strong className="text-aurum-text">tidak bisa dibatalkan</strong>.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 py-5 bg-aurum-danger text-white text-base tracking-[0.12em] uppercase hover:bg-aurum-danger/90 transition disabled:opacity-40 font-semibold"
          >
            {deleting ? "Menghapus..." : "Ya, Hapus"}
          </button>
          <button
            onClick={onClose}
            disabled={deleting}
            className="px-6 py-5 border-2 border-aurum-border text-base text-aurum-text uppercase hover:border-aurum-text transition disabled:opacity-40"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
