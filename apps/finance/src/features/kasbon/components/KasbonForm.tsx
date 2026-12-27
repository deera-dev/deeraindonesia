import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls, localDateStr } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useCreateOrAccumulateKasbon, useUpdateKasbonJumlah } from "../hooks";
import type { Kasbon } from "../schema";

interface KasbonFormProps {
  initial?: Kasbon | null;
  karyawanList: Karyawan[];
  existingRows?: Kasbon[];
  onSave: () => void;
  onClose: () => void;
}

export default function KasbonForm({
  initial,
  karyawanList,
  existingRows,
  onSave,
  onClose,
}: KasbonFormProps) {
  const isEdit = !!initial?.id;
  const createOrAccumulateKasbon = useCreateOrAccumulateKasbon();
  const updateKasbonJumlah = useUpdateKasbonJumlah();
  const [karyawanId, setKaryawanId] = useState(initial?.karyawan_id ?? "");
  const [tanggal, setTanggal] = useState(initial?.tanggal ?? localDateStr());
  const [jumlah, setJumlah] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [saving, setSaving] = useState(false);

  const jumlahPlaceholder = isEdit ? String(initial!.jumlah) : "0";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!karyawanId) {
      toast.error("Pilih karyawan.");
      return;
    }

    const effJumlah = jumlah !== "" ? Number(jumlah) : isEdit ? initial!.jumlah : 0;
    if (!effJumlah || effJumlah <= 0) {
      toast.error("Jumlah harus lebih dari 0.");
      return;
    }
    if (effJumlah > 100_000_000) {
      toast.error("Jumlah terlalu besar. Maksimal Rp 100.000.000 per kasbon.");
      return;
    }

    setSaving(true);
    try {
      const ket = keterangan.trim() || null;

      if (isEdit) {
        const totalDibayar = initial!.jumlah - initial!.sisa;
        if (effJumlah < totalDibayar) {
          toast.error(
            `Jumlah baru tidak boleh kurang dari yang sudah dibayar (${fmtRp(totalDibayar)}).`,
          );
          setSaving(false);
          return;
        }
        const { newSisa } = await updateKasbonJumlah({
          initial: initial!,
          jumlah: effJumlah,
          tanggal,
          keterangan: ket,
        });
        toast.success(`Kasbon diperbarui — jumlah ${fmtRp(effJumlah)}, sisa ${fmtRp(newSisa)}.`);
      } else {
        const result = await createOrAccumulateKasbon({
          karyawanId,
          tanggal,
          jumlah: effJumlah,
          keterangan: ket,
          existingRows,
        });
        if (result.accumulated) {
          toast.success(
            `Ditambahkan ke kasbon ${result.karyawanNama} yang sudah ada. Total sekarang ${fmtRp(result.newJumlah)}.`,
          );
        } else {
          toast.success(`Kasbon ${fmtRp(effJumlah)} dicatat.`);
        }
      }
      onSave();
    } catch (err) {
      toast.error(errorText("Kasbon belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={isEdit ? "Edit Kasbon" : "Kasbon Baru"}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="kasbon-form" className="flex-1" loading={saving}>
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
        </>
      }
    >
      <form id="kasbon-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className={labelCls}>Karyawan *</label>
          <select
            value={karyawanId}
            onChange={(e) => setKaryawanId(e.target.value)}
            className={inputCls}
            required
            disabled={isEdit}
          >
            <option value="">— Pilih karyawan —</option>
            {karyawanList.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className={labelCls}>Tanggal Pinjam</label>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            required
            className={inputCls}
          />
        </div>
        <div className="space-y-1.5">
          <label className={labelCls}>Jumlah Pinjam (Rp)</label>
          <input
            type="number"
            min="1"
            value={jumlah}
            onChange={(e) => setJumlah(e.target.value)}
            placeholder={jumlahPlaceholder}
            className={inputCls}
          />
          {isEdit && (
            <p className="font-body text-[11px] text-aurum-text-muted/70">
              Kosong = tetap{" "}
              <span className="font-body tabular-nums">{fmtRp(initial!.jumlah)}</span>
            </p>
          )}
          {!isEdit && jumlah && (
            <p className="font-body tabular-nums text-xs text-aurum-text-muted">
              {fmtRp(Number(jumlah) || 0)}
            </p>
          )}
          {!isEdit &&
            karyawanId &&
            (existingRows ?? []).some(
              (r) => r.karyawan_id === karyawanId && r.status === "belum",
            ) && (
              <p className="font-body text-[11px] text-aurum-warning">
                Sudah ada kasbon belum lunas, jumlahnya ditambahkan ke kasbon itu.
              </p>
            )}
        </div>
        <div className="space-y-1.5">
          <label className={labelCls}>Keterangan</label>
          <input
            type="text"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder={initial?.keterangan || "Opsional"}
            className={inputCls}
          />
        </div>
      </form>
    </Modal>
  );
}
