import { Button, Modal } from "@deera/shared/components/aurum";
import { warnaName } from "../../../shared/warna";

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
  if (!entries || entries.length === 0) return null;
  const totalQty = entries.reduce((s, [, qty]) => s + qty, 0);

  return (
    <Modal
      open
      compact
      closeOnBack
      title="Stoknya ikut hilang"
      subtitle={`Total ${totalQty} pcs`}
      onClose={onCancel}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onCancel} disabled={loading}>
            Batal
          </Button>
          <Button variant="danger" className="flex-1" onClick={onConfirm} loading={loading}>
            {loading ? "Menyimpan..." : "Ya, hapus dan simpan"}
          </Button>
        </>
      }
    >
      <div className="space-y-3 font-body text-base text-aurum-text">
        <p>
          Warna ini dihapus dari daftar, tapi <strong>masih punya stok</strong>. Kalau dilanjutkan,
          data stoknya <strong>dihapus permanen</strong>.
        </p>
        <ul className="divide-y divide-aurum-border">
          {entries.map(([warna, qty]) => (
            <li key={warna} className="flex items-center justify-between gap-3 py-2">
              <span className="font-bold">{warnaName(warna)}</span>
              <span className="tabular-nums text-aurum-text-muted">{qty} pcs</span>
            </li>
          ))}
        </ul>
        <p>
          Kalau cuma salah ketik nama warna, <strong>batalkan dulu</strong> dan pakai tombol ganti
          nama warna, biar stoknya ikut pindah.
        </p>
      </div>
    </Modal>
  );
}
