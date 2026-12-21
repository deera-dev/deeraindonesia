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
    <div className="fixed inset-0 z-50 flex md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0 hidden md:block" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full h-full md:h-auto md:max-w-sm md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border">
          <h2 className="font-body text-sm tracking-[0.2em] uppercase text-aurum-text">
            Periode Baru
          </h2>
          <button
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-danger text-2xl leading-none transition"
          >
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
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
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 py-3 font-body text-sm tracking-[0.18em] uppercase border-2 border-aurum-border text-aurum-text disabled:opacity-50 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 font-body text-sm tracking-[0.18em] uppercase text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
            >
              {saving ? "Membuat..." : "Buat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
