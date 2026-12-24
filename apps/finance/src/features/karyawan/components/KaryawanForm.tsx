import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { inputCls, labelCls } from "../../../shared/lib/format";
import { useSaveKaryawan } from "../hooks";
import type { Karyawan } from "../schema";
import { TIM_OPTIONS } from "../utils";

interface KaryawanFormProps {
  initial?: Karyawan | null;
  onSave: () => void;
  onClose: () => void;
}

export default function KaryawanForm({ initial, onSave, onClose }: KaryawanFormProps) {
  const isEdit = !!initial?.id;
  const saveKaryawan = useSaveKaryawan();
  const [form, setForm] = useState({
    nama: initial?.nama ?? "",
    tim: initial?.tim ?? "jahit",
    no_rekening: initial?.no_rekening ?? "",
    nama_bank: initial?.nama_bank ?? "",
    aktif: initial?.aktif ?? true,
  });
  const [saving, setSaving] = useState(false);

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.nama.trim()) {
      toast.error("Nama wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        nama: form.nama.trim(),
        tim: form.tim,
        no_rekening: form.no_rekening.trim() || null,
        nama_bank: form.nama_bank.trim() || null,
        aktif: form.aktif,
      };
      await saveKaryawan(payload, isEdit ? initial : null);
      toast.success(
        isEdit
          ? `${form.nama.trim()} berhasil diperbarui.`
          : `${form.nama.trim()} berhasil ditambahkan.`,
      );
      onSave();
    } catch (err) {
      toast.error(errorText("Data karyawan belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={isEdit ? "Edit Karyawan" : "Tambah Karyawan"}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="karyawan-form" className="flex-1" loading={saving}>
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
        </>
      }
    >
      <form id="karyawan-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className={labelCls}>Nama Karyawan *</label>
          <input
            type="text"
            value={form.nama}
            onChange={(e) => set("nama", e.target.value)}
            placeholder="NAMA LENGKAP"
            className={inputCls}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label className={labelCls}>Tim</label>
          <select
            value={form.tim}
            onChange={(e) => set("tim", e.target.value)}
            className={inputCls}
          >
            {TIM_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className={labelCls}>No. Rekening</label>
          <input
            type="text"
            value={form.no_rekening}
            onChange={(e) => set("no_rekening", e.target.value)}
            placeholder="Nomor rekening bank"
            className={inputCls}
          />
        </div>

        <div className="space-y-1.5">
          <label className={labelCls}>Nama Bank</label>
          <input
            type="text"
            value={form.nama_bank}
            onChange={(e) => set("nama_bank", e.target.value)}
            placeholder="BCA / BNI / Mandiri / ..."
            className={inputCls}
          />
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <div
            onClick={() => set("aktif", !form.aktif)}
            className={`w-10 h-6 rounded-full flex items-center transition-colors ${form.aktif ? "bg-aurum-accent" : "bg-aurum-border"}`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${form.aktif ? "translate-x-[18px]" : "translate-x-0.5"}`}
            />
          </div>
          <span className="font-body text-sm text-aurum-text">
            {form.aktif ? "Aktif" : "Tidak Aktif"}
          </span>
        </label>
      </form>
    </Modal>
  );
}
