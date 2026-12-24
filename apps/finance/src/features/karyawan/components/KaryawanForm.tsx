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
    <div className="fixed inset-0 z-50 flex md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0 hidden md:block" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full h-full md:h-auto md:max-w-lg md:border-2 border-aurum-border shadow-xl flex flex-col md:max-h-[90dvh]">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-aurum-border">
          <h2 className="font-body text-sm tracking-[0.2em] uppercase text-aurum-text">
            {isEdit ? "Edit Karyawan" : "Tambah Karyawan"}
          </h2>
          <button
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-danger transition text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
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
          </div>

          <div className="shrink-0 border-t border-aurum-border px-5 pt-3 pb-4 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 py-3 font-body text-sm tracking-[0.18em] uppercase border-2 border-aurum-border text-aurum-text hover:border-aurum-text transition disabled:opacity-50"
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
