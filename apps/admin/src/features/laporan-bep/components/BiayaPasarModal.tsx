import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { type BiayaMap, DEFAULT_BIAYA_PASAR } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useSaveBiayaPasar } from "../hooks";
import { type DefaultBiaya, LOC_LABEL, MARKET_LOCS } from "../utils";

type BiayaForm = Record<string, { transport_per_trip: string; sewa_lapak_per_tahun: string }>;
type BiayaFormKey = "transport_per_trip" | "sewa_lapak_per_tahun";

export default function BiayaPasarModal({
  biayaMap,
  onClose,
  onSaved,
}: {
  biayaMap: BiayaMap;
  onClose: () => void;
  onSaved: () => void;
}) {
  useBackButtonClose(true, onClose);
  const saveBiayaPasar = useSaveBiayaPasar();
  const [form, setForm] = useState(() => {
    const f: BiayaForm = {};
    for (const loc of MARKET_LOCS) {
      const row = biayaMap[loc];
      f[loc] = {
        transport_per_trip:
          row && (row.transport_per_trip ?? 0) > 0 ? String(row.transport_per_trip) : "",
        sewa_lapak_per_tahun:
          row && (row.sewa_lapak_per_tahun ?? 0) > 0 ? String(row.sewa_lapak_per_tahun) : "",
      };
    }
    return f;
  });
  const [saving, setSaving] = useState(false);

  function set(loc: string, key: BiayaFormKey, val: string) {
    setForm((f) => ({ ...f, [loc]: { ...f[loc]!, [key]: val } }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await saveBiayaPasar(
        MARKET_LOCS.map((loc) => ({
          lokasi: loc,
          transport_per_trip:
            Number(form[loc]!.transport_per_trip) ||
            (DEFAULT_BIAYA_PASAR as DefaultBiaya)[loc]!.transport_per_trip,
          sewa_lapak_per_tahun:
            Number(form[loc]!.sewa_lapak_per_tahun) ||
            (DEFAULT_BIAYA_PASAR as DefaultBiaya)[loc]!.sewa_lapak_per_tahun,
          updated_at: new Date().toISOString(),
        })),
      );
      toast.success("Biaya pasar disimpan.");
      onSaved();
    } catch (err) {
      toast.error(friendlyError("menyimpan biaya pasar", err));
    }
    setSaving(false);
  }

  const inputCls =
    "w-full bg-aurum-surface border border-aurum-border text-aurum-text px-3 py-2 font-body text-sm outline-none focus:border-aurum-accent transition";

  return (
    <div className="fixed inset-0 z-50 flex md:items-center md:justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0 hidden md:block" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full h-full md:h-auto md:max-w-lg md:border-2 border-aurum-border shadow-xl flex flex-col md:max-h-[90dvh]">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-aurum-border">
          <h2 className="font-body text-sm tracking-[0.2em] uppercase text-aurum-text">
            Atur Biaya Pasar
          </h2>
          <button
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-danger text-2xl leading-none transition"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          <p className="text-xs text-aurum-text-muted">
            Ongkos transport &amp; sewa lapak dipakai untuk hitung HPP Pasar per hari. Margin per
            pcs &amp; harga jual diambil otomatis dari transaksi POS — tidak perlu diisi manual.
          </p>
          {MARKET_LOCS.map((loc) => (
            <div key={loc} className="space-y-3">
              <p className="font-body text-xs tracking-[0.15em] uppercase text-aurum-accent font-semibold">
                {LOC_LABEL[loc]}
              </p>
              <div className="space-y-1.5">
                <label className="text-xs text-aurum-text-muted">Transport per trip (Rp)</label>
                <input
                  type="number"
                  min="0"
                  value={form[loc]!.transport_per_trip}
                  onChange={(e) => set(loc, "transport_per_trip", e.target.value)}
                  placeholder={String(
                    (DEFAULT_BIAYA_PASAR as DefaultBiaya)[loc]!.transport_per_trip,
                  )}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-aurum-text-muted">Sewa lapak per tahun (Rp)</label>
                <input
                  type="number"
                  min="0"
                  value={form[loc]!.sewa_lapak_per_tahun}
                  onChange={(e) => set(loc, "sewa_lapak_per_tahun", e.target.value)}
                  placeholder={String(
                    (DEFAULT_BIAYA_PASAR as DefaultBiaya)[loc]!.sewa_lapak_per_tahun,
                  )}
                  className={inputCls}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="shrink-0 border-t border-aurum-border px-5 pt-3 pb-4 flex gap-2">
          <button
            onClick={onClose}
            disabled={saving}
            className="flex-1 py-3 font-body text-sm tracking-[0.18em] uppercase border-2 border-aurum-border text-aurum-text disabled:opacity-50"
          >
            Batal
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-3 font-body text-sm tracking-[0.18em] uppercase text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </div>
    </div>
  );
}
