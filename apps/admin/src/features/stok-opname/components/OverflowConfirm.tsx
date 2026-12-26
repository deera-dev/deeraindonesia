import { ConfirmDialog } from "@deera/shared/components/aurum";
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
    <ConfirmDialog
      open
      title="Kurangi stok gudang?"
      message={`Stok ${kode} melebihi produksi, jadi ${take} pcs akan otomatis diambil dari gudang.`}
      confirmLabel="Ya, lanjut"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
