import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
export interface OrphanStokConfirmModalProps {
  entries: Array<[string, number]> | null | undefined;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

export default function OrphanStokConfirmModal({
  entries,
  onConfirm,
  onCancel,
  loading,
}: OrphanStokConfirmModalProps) {
  useBackButtonClose(!!(entries && entries.length > 0), onCancel);

  if (!entries || entries.length === 0) return null;
  const totalQty = entries.reduce((s, [, qty]) => s + qty, 0);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
      <div className="absolute inset-0" onClick={onCancel} />

      <div className="relative bg-aurum-surface w-full max-w-sm mx-auto border-2 border-aurum-border shadow-2xl overflow-hidden">
        <div className="bg-aurum-danger px-4 py-3 flex items-center justify-between">
          <span className="text-sm tracking-[0.1em] uppercase text-white font-medium">
            Stok Akan Hilang
          </span>
          <button
            aria-label="Tutup"
            onClick={onCancel}
            className="text-white/60 hover:text-white transition text-xl"
          >
            ✕
          </button>
        </div>

        <div className="p-5">
          <p className="text-sm text-aurum-text leading-relaxed mb-3">
            Warna berikut dihapus dari daftar tapi <strong>masih punya stok</strong>. Kalau
            dilanjutkan, data stok warna ini akan <strong>dihapus permanen</strong> (bukan cuma
            disembunyikan) — total <strong>{totalQty} pcs</strong>:
          </p>
          <ul className="mb-4 text-sm text-aurum-text bg-aurum-surface-raised border border-aurum-border px-3 py-2 space-y-1">
            {entries.map(([warna, qty]) => (
              <li key={warna} className="flex items-center justify-between">
                <span className="font-medium">{warna}</span>
                <span className="text-aurum-text-muted">{qty} pcs</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-aurum-text leading-relaxed mb-4">
            Kalau ini cuma salah ketik nama warna, <strong>batalkan dulu</strong> dan pakai tombol
            ganti nama warna (bukan hapus+tambah baru) supaya stoknya ikut pindah.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onCancel}
              disabled={loading}
              className="py-3 text-sm tracking-[0.08em] uppercase font-semibold text-aurum-text-muted border border-aurum-border hover:text-aurum-text hover:border-aurum-text transition disabled:opacity-40"
            >
              Batal
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="py-3 text-sm tracking-[0.08em] uppercase font-semibold text-aurum-on-accent bg-aurum-danger hover:bg-aurum-danger/90 transition disabled:opacity-40"
            >
              {loading ? "Menyimpan..." : "Ya, Hapus & Simpan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
