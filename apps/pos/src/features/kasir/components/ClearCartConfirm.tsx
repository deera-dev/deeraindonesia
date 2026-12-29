import { ConfirmDialog } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";

export default function ClearCartConfirm({
  itemCount,
  hasExchange = false,
  onClose,
  onConfirm,
}: {
  itemCount: number;
  hasExchange?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  useBackButtonClose(true, onClose);

  return (
    <ConfirmDialog
      open
      title="Kosongkan keranjang?"
      message={`${itemCount} jenis barang di keranjang akan dihapus semua.${hasExchange ? " Potongan Tukar Tambah ikut dibatalkan." : ""} Ini tidak bisa dibatalkan.`}
      confirmLabel="Ya, Kosongkan"
      danger
      onConfirm={onConfirm}
      onCancel={onClose}
    />
  );
}
