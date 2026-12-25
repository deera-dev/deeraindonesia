import { ConfirmDialog } from "@deera/shared/components/aurum";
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
    <ConfirmDialog
      open
      title="Kosongkan keranjang?"
      message={`${itemCount} jenis barang di keranjang akan dihapus semua. Ini tidak bisa dibatalkan.`}
      confirmLabel="Ya, Kosongkan"
      danger
      onConfirm={onConfirm}
      onCancel={onClose}
    />
  );
}
