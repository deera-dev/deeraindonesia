import { Button, EmptyState, Modal } from "@deera/shared/components/aurum";
import type { TransferItem } from "@deera/shared/features/transfers/schema";
import TransferContents from "./TransferContents";

export default function RecapSheet({
  items,
  total,
  onPick,
  onClose,
}: {
  items: TransferItem[];
  total: number;
  onPick: (kode: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open
      compact
      closeOnBack
      title="Isi transfer"
      subtitle={`${total} pcs`}
      onClose={onClose}
      footer={
        <Button className="flex-1" onClick={onClose}>
          Selesai
        </Button>
      }
    >
      {items.length > 0 ? (
        <TransferContents items={items} onPick={onPick} />
      ) : (
        <EmptyState message="Belum ada barang." />
      )}
    </Modal>
  );
}
