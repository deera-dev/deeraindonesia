import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls, localDateStr } from "../../../shared/lib/format";
import { useSavePettycash } from "../hooks";
import type { Pettycash } from "../schema";
import { PETTYCASH_KATEGORI_OPTIONS } from "../utils";

interface PettycashFormProps {
  initial?: Pettycash | null;
  onSave: () => void;
  onClose: () => void;
}

export default function PettycashForm({ initial, onSave, onClose }: PettycashFormProps) {
  const isEdit = !!initial?.id;
  const savePettycash = useSavePettycash();
  const [form, setForm] = useState({
    tanggal: initial?.tanggal ?? localDateStr(),
    jenis: initial?.jenis ?? "keluar",
    kategori: initial?.kategori ?? "Operasional",
    keterangan: "",
    jumlah: "",
  });
  const [saving, setSaving] = useState(false);

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const rJumlah = form.jumlah !== "" ? Number(form.jumlah) : (initial?.jumlah ?? 0);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (rJumlah <= 0) {
      toast.error("Jumlah harus lebih dari 0.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        tanggal: form.tanggal,
        jenis: form.jenis,
        kategori: form.kategori,
        keterangan: form.keterangan.trim() || initial?.keterangan || null,
        jumlah: rJumlah,
      };
      await savePettycash(payload, isEdit ? initial : null);
      toast.success(
        `${form.jenis === "isi" ? "Isi ulang" : "Pengeluaran"} Rp ${rJumlah.toLocaleString("id-ID")} ${isEdit ? "diperbarui" : "dicatat"}.`,
      );
      onSave();
    } catch (err) {
      toast.error(errorText("Petty cash belum tersimpan.", err));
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
            {isEdit ? "Edit Petty Cash" : "Catat Petty Cash"}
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
              <label className={labelCls}>Jenis</label>
              <div className="flex gap-2">
                {[
                  { v: "isi", label: "↓ Isi Ulang" },
                  { v: "keluar", label: "↑ Pengeluaran" },
                ].map(({ v, label }) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => set("jenis", v)}
                    className={`flex-1 py-2.5 font-body text-sm tracking-[0.15em] uppercase border-2 transition ${
                      form.jenis === v
                        ? v === "isi"
                          ? "border-aurum-success text-aurum-success bg-aurum-success/5"
                          : "border-aurum-danger text-aurum-danger bg-aurum-danger/5"
                        : "border-aurum-border text-aurum-text-muted"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className={labelCls}>Tanggal</label>
              <input
                type="date"
                value={form.tanggal}
                onChange={(e) => set("tanggal", e.target.value)}
                required
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <label className={labelCls}>Kategori</label>
              <select
                value={form.kategori}
                onChange={(e) => set("kategori", e.target.value)}
                className={inputCls}
              >
                {PETTYCASH_KATEGORI_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className={labelCls}>Keterangan</label>
              <input
                type="text"
                value={form.keterangan}
                onChange={(e) => set("keterangan", e.target.value)}
                placeholder={initial?.keterangan || "Deskripsi singkat"}
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <label className={labelCls}>Jumlah (Rp)</label>
              <input
                type="number"
                min="1"
                value={form.jumlah}
                onChange={(e) => set("jumlah", e.target.value)}
                placeholder={initial?.jumlah != null ? String(initial.jumlah) : "0"}
                required
                className={inputCls}
              />
              {rJumlah > 0 && (
                <p className="font-body tabular-nums text-xs text-aurum-text-muted">
                  {fmtRp(rJumlah)}
                </p>
              )}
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
