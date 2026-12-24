import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import { useUpdateKasbonRiwayatItem } from "../hooks";
import type { Kasbon, KasbonRiwayat } from "../schema";

interface RiwayatEditModalProps {
  kasbon: Kasbon;
  jenis: string;
  index: number;
  entry: KasbonRiwayat;
  onClose: () => void;
  onSave: () => void;
}

export default function RiwayatEditModal({
  kasbon,
  jenis,
  index,
  entry,
  onClose,
  onSave,
}: RiwayatEditModalProps) {
  const updateKasbonRiwayatItem = useUpdateKasbonRiwayatItem();
  const [tanggal, setTanggal] = useState(entry.tanggal ?? "");
  const [jumlah, setJumlah] = useState(String(entry.jumlah ?? ""));
  const [keterangan, setKeterangan] = useState(entry.keterangan ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const jml = Number(jumlah);
    if (!jml || jml <= 0) {
      toast.error("Jumlah harus lebih dari 0.");
      return;
    }
    setSaving(true);
    try {
      const { newSisa } = await updateKasbonRiwayatItem({
        kasbon,
        jenis,
        index,
        tanggal,
        jumlah: jml,
        keterangan: keterangan.trim() || null,
      });
      toast.success(`Riwayat diperbarui. Sisa sekarang ${fmtRp(newSisa)}.`);
      onSave();
    } catch (err) {
      toast.error(errorText("Perubahan riwayat kasbon belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={`Edit Riwayat ${jenis === "tambah" ? "Tambahan" : "Cicilan"}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="riwayat-edit-form" className="flex-1" loading={saving}>
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
        </>
      }
    >
      <form id="riwayat-edit-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className={labelCls}>Tanggal</label>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            required
            className={inputCls}
          />
        </div>
        <div className="space-y-1.5">
          <label className={labelCls}>Jumlah (Rp)</label>
          <input
            type="number"
            min="1"
            value={jumlah}
            onChange={(e) => setJumlah(e.target.value)}
            required
            className={inputCls}
          />
          {jumlah && (
            <p className="font-body tabular-nums text-xs text-aurum-text-muted">
              {fmtRp(Number(jumlah) || 0)}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <label className={labelCls}>Keterangan</label>
          <input
            type="text"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder="Opsional"
            className={inputCls}
          />
        </div>
      </form>
    </Modal>
  );
}
