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
    <div className="fixed inset-0 z-50 flex md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0 hidden md:block" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full h-full md:h-auto md:max-w-lg md:border-2 border-aurum-border shadow-xl flex flex-col md:max-h-[90dvh]">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-aurum-border">
          <h2 className="font-body text-sm tracking-[0.2em] uppercase text-aurum-text">
            {isEdit ? "Edit Kasbon" : "Kasbon Baru"}
          </h2>
          <button
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-danger text-2xl leading-none transition"
          >
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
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
                  Kosongkan untuk tetap memakai jumlah lama (
                  <span className="font-body tabular-nums">{fmtRp(initial!.jumlah)}</span>).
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
                    Karyawan ini sudah punya kasbon belum lunas — jumlah akan diakumulasikan ke
                    kasbon yang sama.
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
          </div>
          <div className="shrink-0 border-t border-aurum-border px-5 pt-3 pb-4 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 py-3 font-body text-sm tracking-[0.18em] uppercase border-2 border-aurum-border text-aurum-text disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 font-body text-sm tracking-[0.18em] uppercase text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
