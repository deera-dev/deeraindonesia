import { ConfirmDialog } from "@deera/shared/components/aurum";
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
    <ConfirmDialog
      open
      title={`Hapus pengiriman ${pengiriman.pengiriman_no}?`}
      message={`Data pengiriman ke ${pengiriman.nama_penerima ?? "-"} akan dihapus permanen dan tidak bisa dikembalikan.`}
      confirmLabel="Hapus"
      danger
      loading={loading}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
