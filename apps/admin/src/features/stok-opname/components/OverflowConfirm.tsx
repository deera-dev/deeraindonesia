import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
export default function OverflowConfirm({
  kode,
  take,
  onConfirm,
  onCancel,
}: {
  kode: string;
  take: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useBackButtonClose(true, onCancel);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-aurum-surface border-2 border-aurum-border shadow-xl w-full max-w-sm">
        <div className="p-4 space-y-1.5">
          <h2 className="font-display text-aurum-accent text-lg">Kurangi stok gudang?</h2>
          <p className="text-sm text-aurum-text">
            Stok {kode} melebihi produksi, jadi <b>{take} pcs</b> akan otomatis diambil dari gudang.
          </p>
        </div>
        <div className="flex gap-2 p-4 border-t border-aurum-border">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 text-sm font-semibold uppercase tracking-[0.06em] border-2 border-aurum-border text-aurum-text-muted"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 text-sm font-bold uppercase tracking-[0.06em] bg-aurum-accent text-aurum-on-accent"
          >
            Ya, lanjut
          </button>
        </div>
      </div>
    </div>
  );
}
