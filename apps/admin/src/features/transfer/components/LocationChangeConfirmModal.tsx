import { ConfirmDialog } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";

export default function LocationChangeConfirmModal({
  title,
  description,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useBackButtonClose(true, onCancel);

  return (
    <ConfirmDialog
      open
      title={title}
      message={description}
      confirmLabel="Ya, Ganti"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
