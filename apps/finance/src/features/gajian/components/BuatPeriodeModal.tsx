import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { getSabtu, inputCls, labelCls } from "../../../shared/lib/format";
import { useCreateGajianPeriode } from "../hooks";

export default function BuatPeriodeModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (id: string) => void;
}) {
  const [tanggal, setTanggal] = useState(getSabtu());
  const [saving, setSaving] = useState(false);
  const createGajianPeriode = useCreateGajianPeriode();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const id = await createGajianPeriode(tanggal);
      onSave(id);
    } catch (err) {
      toast.error(errorText("Periode belum dibuat.", err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title="Periode Baru"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="buat-periode-form" className="flex-1" loading={saving}>
            {saving ? "Membuat..." : "Buat"}
          </Button>
        </>
      }
    >
      <form id="buat-periode-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className={labelCls}>Tanggal Sabtu</label>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className={inputCls}
            required
          />
        </div>
      </form>
    </Modal>
  );
}
