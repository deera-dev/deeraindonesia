import { Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useRef, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { loadSaleForEdit, useUpdateSale } from "../../penjualan";
import EditSaleModal from "./EditSaleModal";

/** Edits the newest copy of a sale, so a change made on another phone is never overwritten. */
export default function EditSale({
  sale,
  onClose,
  onChanged,
}: {
  sale: LocalSale;
  onClose: () => void;
  /** The sale was saved, or turned out to be deleted. */
  onChanged: () => void;
}) {
  const updateSale = useUpdateSale();
  const [fresh, setFresh] = useState<LocalSale | null>(null);
  const callbacks = useRef({ onClose, onChanged });
  callbacks.current = { onClose, onChanged };

  useEffect(() => {
    let isCurrent = true;
    loadSaleForEdit(sale)
      .then((loaded) => {
        if (!isCurrent) return;
        if (loaded) return setFresh(loaded);
        toast.error("Transaksi ini sudah dihapus.");
        callbacks.current.onClose();
        callbacks.current.onChanged();
      })
      .catch((err) => {
        if (!isCurrent) return;
        toast.error(friendlyError("membuka transaksi", err));
        callbacks.current.onClose();
      });
    return () => {
      isCurrent = false;
    };
  }, [sale]);

  async function save(updated: LocalSale) {
    try {
      await updateSale(updated);
      onClose();
      toast.success("Perubahan transaksi disimpan.");
      onChanged();
    } catch (err) {
      toast.error(friendlyError("menyimpan perubahan transaksi", err));
    }
  }

  if (fresh) return <EditSaleModal sale={fresh} onClose={onClose} onSave={save} />;
  return (
    <Modal open compact closeOnBack title="Ubah Transaksi" onClose={onClose}>
      <p role="status" className="text-center text-base text-aurum-text-muted py-10">
        Memuat transaksi...
      </p>
    </Modal>
  );
}
