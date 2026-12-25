import { useId } from "react";
import type { CmtVendor } from "../schema";
import { findCmtVendor } from "../utils";

const inputCls =
  "w-full border border-aurum-border bg-aurum-surface px-3 py-2 text-sm text-aurum-text";

export default function VendorInput({
  vendors,
  nama,
  onNamaChange,
  lokasi,
  onLokasiChange,
  onVendorMatch,
}: {
  vendors: CmtVendor[];
  nama: string;
  onNamaChange: (value: string) => void;
  lokasi?: string | null;
  onLokasiChange?: (value: string) => void;
  onVendorMatch?: (vendor: CmtVendor | null) => void;
}) {
  const listId = useId();
  const known = findCmtVendor(vendors, nama);

  function handleNama(value: string) {
    onNamaChange(value);
    const v = findCmtVendor(vendors, value);
    if (v && onLokasiChange) onLokasiChange(v.lokasi ?? "");
    if (onVendorMatch) onVendorMatch(v);
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <label htmlFor={`${listId}-nama`} className="text-xs text-aurum-text-muted">
          Nama Vendor *
        </label>
        <input
          id={`${listId}-nama`}
          type="text"
          required
          list={`${listId}-list`}
          value={nama}
          onChange={(e) => handleNama(e.target.value)}
          placeholder="— Pilih vendor atau ketik baru —"
          autoComplete="off"
          className={inputCls}
        />
        <datalist id={`${listId}-list`}>
          {(vendors ?? []).map((v) => (
            <option
              key={v.nama}
              value={v.nama}
              label={v.lokasi ? `${v.nama} — ${v.lokasi}` : v.nama}
            />
          ))}
        </datalist>
        {nama.trim() && (
          <p className="text-[11px] text-aurum-text-muted/70">
            {known ? "Vendor tersimpan" : "Vendor baru, otomatis tersimpan setelah disimpan"}
          </p>
        )}
      </div>
      {onLokasiChange && (
        <div className="space-y-1">
          <label htmlFor={`${listId}-lokasi`} className="text-xs text-aurum-text-muted">
            Lokasi Vendor (info internal, tidak dicetak)
          </label>
          <input
            id={`${listId}-lokasi`}
            type="text"
            value={lokasi ?? ""}
            onChange={(e) => onLokasiChange(e.target.value)}
            placeholder="Mis. Kampung Cideng, Gg. Mawar no. 3"
            className={inputCls}
          />
        </div>
      )}
    </div>
  );
}
