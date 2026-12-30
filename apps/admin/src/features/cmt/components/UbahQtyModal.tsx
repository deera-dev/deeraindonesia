import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useUpdateQtyKirimCmtJahit } from "../hooks";
import type { KirimGroup } from "../schema";
import KirimQtyRows from "./KirimQtyRows";

/** Corrects what was sent; only rows that are still at the vendor. */
export default function UbahQtyModal({
  group,
  photoOf,
  onClose,
}: {
  group: KirimGroup;
  photoOf: (kode: string) => string | null | undefined;
  onClose: () => void;
}) {
  const isWide = useWideScreen(TABLE_WIDTH);
  const { updateQtyKirim, saving } = useUpdateQtyKirimCmtJahit();
  const rows = group.rows.filter((r) => r.status === "dikirim");
  const [qty, setQty] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((r) => [r.id, String(r.qty)])),
  );
  const total = rows.reduce((n, r) => n + (Number(qty[r.id]) || 0), 0);

  async function handleSave() {
    try {
      await updateQtyKirim({
        kirimNo: group.kirimNo,
        items: rows.map((r) => ({ id: r.id, qty: Number(qty[r.id]) || 0 })),
      });
      toast.success("Jumlah kiriman kesimpan.");
      onClose();
    } catch (err) {
      toast.error(friendlyError("menyimpan jumlah kirim", err));
    }
  }

  return (
    <Modal
      open
      compact
      size={isWide ? "wide" : "default"}
      closeOnBack
      title="Ubah jumlah kiriman"
      subtitle={`${group.namaVendor}, ${group.kirimNo}`}
      onClose={onClose}
      footer={
        <Button className="w-full" loading={saving} onClick={() => void handleSave()}>
          Simpan {total} pcs
        </Button>
      }
    >
      <KirimQtyRows
        rows={rows}
        qty={qty}
        photoOf={photoOf}
        onChange={(id, v) => setQty((prev) => ({ ...prev, [id]: v }))}
      />
    </Modal>
  );
}
