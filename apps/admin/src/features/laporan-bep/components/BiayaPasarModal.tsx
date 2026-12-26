import { Button, Modal } from "@deera/shared/components/aurum";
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
    "w-full h-11 rounded-lg bg-aurum-surface border border-aurum-border text-aurum-text px-3 font-body text-base outline-none focus:border-aurum-accent transition";

  return (
    <Modal
      open
      title="Atur Biaya Pasar"
      onClose={onClose}
      footer={
        <div className="flex gap-2 w-full">
          <Button variant="outline" onClick={onClose} disabled={saving} className="flex-1">
            Batal
          </Button>
          <Button onClick={handleSave} loading={saving} className="flex-1">
            Simpan
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <p className="text-sm text-aurum-text-muted">
          Ongkos transport &amp; sewa lapak dipakai untuk hitung HPP Pasar per hari. Margin per pcs
          &amp; harga jual diambil otomatis dari transaksi POS — tidak perlu diisi manual.
        </p>
        {MARKET_LOCS.map((loc) => (
          <div key={loc} className="space-y-3">
            <p className="font-body text-sm text-aurum-accent font-semibold">{LOC_LABEL[loc]}</p>
            <div className="space-y-1.5">
              <label htmlFor={`transport-${loc}`} className="text-sm text-aurum-text-muted">
                Transport per trip (Rp)
              </label>
              <input
                id={`transport-${loc}`}
                type="number"
                inputMode="numeric"
                min="0"
                value={form[loc]!.transport_per_trip}
                onChange={(e) => set(loc, "transport_per_trip", e.target.value)}
                placeholder={String((DEFAULT_BIAYA_PASAR as DefaultBiaya)[loc]!.transport_per_trip)}
                className={inputCls}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`sewa-${loc}`} className="text-sm text-aurum-text-muted">
                Sewa lapak per tahun (Rp)
              </label>
              <input
                id={`sewa-${loc}`}
                type="number"
                inputMode="numeric"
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
    </Modal>
  );
}
