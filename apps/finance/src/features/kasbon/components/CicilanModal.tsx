import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls, localDateStr } from "../../../shared/lib/format";
import { usePayCicilan } from "../hooks";
import type { Kasbon } from "../schema";

interface CicilanModalProps {
  kasbon: Kasbon;
  onClose: () => void;
  onSave: () => void;
}

export default function CicilanModal({ kasbon, onClose, onSave }: CicilanModalProps) {
  const payCicilan = usePayCicilan();
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState(localDateStr());
  const [keterangan, setKeterangan] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const bayar = Number(jumlah);
    if (!bayar || bayar <= 0) {
      toast.error("Jumlah cicilan harus > 0.");
      return;
    }
    if (bayar > kasbon.sisa) {
      toast.error(`Cicilan melebihi sisa (${fmtRp(kasbon.sisa)}).`);
      return;
    }
    setSaving(true);
    try {
      const { newSisa, newStatus } = await payCicilan({
        kasbon,
        jumlah: bayar,
        tanggal,
        keterangan: keterangan.trim() || null,
      });
      toast.success(
        newStatus === "lunas" ? "Kasbon lunas!" : `Cicilan dicatat. Sisa: ${fmtRp(newSisa)}`,
      );
      onSave();
    } catch (err) {
      toast.error(errorText("Cicilan belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0 hidden md:block" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full h-full md:h-auto md:max-w-md md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-aurum-border">
          <h2 className="font-body text-sm tracking-[0.2em] uppercase text-aurum-text">
            Bayar Cicilan
          </h2>
          <button
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-danger text-2xl leading-none transition"
          >
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-5 py-5 space-y-4">
          <div className="bg-aurum-accent-soft border border-aurum-accent p-3 flex items-center justify-between">
            <span className="font-body text-xs text-aurum-text-muted uppercase tracking-wide">
              Sisa Kasbon
            </span>
            <span className="font-body tabular-nums text-aurum-accent text-lg leading-none">
              {fmtRp(kasbon.sisa)}
            </span>
          </div>
          <div className="space-y-1.5">
            <label className={labelCls}>Tanggal Bayar</label>
            <input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              required
              className={inputCls}
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelCls}>Jumlah Cicilan (Rp)</label>
            <input
              type="number"
              min="1"
              max={kasbon.sisa}
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              placeholder="0"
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
              placeholder="Potong gaji, dll"
              className={inputCls}
            />
          </div>
          <div className="flex gap-2">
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
              {saving ? "Menyimpan..." : "Bayar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
