import { Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useKeepOrdersQuery } from "../hooks";
import type { KeepOrder } from "../schema";
import KeepList from "./KeepList";

export default function KeepListModal({
  onClose,
  onPaid,
  onEdit,
  cartHasItems = false,
  editingKeepId = null,
}: {
  onClose: () => void;
  onPaid?: () => void;
  onEdit?: (keep: KeepOrder) => void;
  cartHasItems?: boolean;
  editingKeepId?: string | null;
}) {
  const { data: allList = [] } = useKeepOrdersQuery();
  useBackButtonClose(true, onClose);

  return (
    <Modal
      open
      title={`Keep belum dibayar${allList.length ? ` (${allList.length})` : ""}`}
      onClose={onClose}
    >
      <KeepList
        onPaid={onPaid}
        onEdit={onEdit}
        cartHasItems={cartHasItems}
        editingKeepId={editingKeepId}
      />
    </Modal>
  );
}
