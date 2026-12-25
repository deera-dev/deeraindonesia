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
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <h2 className="text-base font-semibold text-aurum-text">
            Keep belum dibayar{allList.length ? ` (${allList.length})` : ""}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="text-aurum-text-muted hover:text-aurum-text text-2xl w-11 h-11"
          >
            ×
          </button>
        </div>
        <KeepList
          onPaid={onPaid}
          onEdit={onEdit}
          cartHasItems={cartHasItems}
          editingKeepId={editingKeepId}
        />
      </div>
    </div>
  );
}
