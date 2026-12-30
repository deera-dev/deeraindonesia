import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useSetorKirimCmtJahit } from "../hooks";
import type { KirimGroup } from "../schema";
import { DateNoteFold } from "./fields";
import KirimQtyRows from "./KirimQtyRows";

export default function SetorModal({
  group,
  photoOf,
  onClose,
}: {
  group: KirimGroup;
  photoOf: (kode: string) => string | null | undefined;
  onClose: () => void;
}) {
  const isWide = useWideScreen(TABLE_WIDTH);
  const { setorKirim, submitting } = useSetorKirimCmtJahit();
  const pendingRows = group.rows.filter((r) => r.status === "dikirim");
  const [qtyByRow, setQtyByRow] = useState<Record<string, string>>(() =>
    Object.fromEntries(pendingRows.map((r) => [r.id, String(r.qty)])),
  );
  const [tanggalSetor, setTanggalSetor] = useState(() => localDateStr());
  const [catatan, setCatatan] = useState("");
  const sent = pendingRows.reduce((n, r) => n + (Number(r.qty) || 0), 0);
  const received = pendingRows.reduce((n, r) => n + (Number(qtyByRow[r.id]) || 0), 0);

  async function handleSubmit() {
    try {
      await setorKirim({
        kirimNo: group.kirimNo,
        tanggalSetor,
        itemsSetor: pendingRows.map((r) => ({ id: r.id, qtySetor: Number(qtyByRow[r.id]) || 0 })),
        catatan,
      });
      toast.success(`${received} pcs dari ${group.namaVendor} diterima, lanjut ke Finishing.`);
      onClose();
    } catch (err) {
      toast.error(friendlyError("menyimpan setoran CMT", err));
    }
  }

  return (
    <Modal
      open
      compact
      size={isWide ? "wide" : "default"}
      closeOnBack
      title={`Terima dari ${group.namaVendor}`}
      subtitle="Ubah yang jumlahnya beda aja"
      onClose={onClose}
      footer={
        <Button
          variant="highlight"
          className="w-full"
          loading={submitting}
          disabled={!tanggalSetor}
          onClick={() => void handleSubmit()}
        >
          Terima {received} dari {sent} pcs
        </Button>
      }
    >
      <KirimQtyRows
        rows={pendingRows}
        qty={qtyByRow}
        photoOf={photoOf}
        onChange={(id, v) => setQtyByRow((prev) => ({ ...prev, [id]: v }))}
      />
      <div className="mt-2 -mx-3.5">
        <DateNoteFold
          dateLabel="Tanggal terima"
          date={tanggalSetor}
          onDate={setTanggalSetor}
          note={catatan}
          onNote={setCatatan}
        />
      </div>
    </Modal>
  );
}
