import {
  ChoiceChips,
  choiceChipClass,
  fieldInputClass,
  fieldLabelClass,
} from "@deera/shared/components/aurum";
import { useId, useState } from "react";
import type { CmtVendor } from "../schema";
import { findCmtVendor, vendorsByRecent } from "../utils";

const SHOWN = 6;

export default function VendorInput({
  vendors,
  recent = [],
  nama,
  onNamaChange,
  lokasi,
  onLokasiChange,
  onVendorMatch,
}: {
  vendors: CmtVendor[];
  /** Vendor names, last used first. */
  recent?: string[];
  nama: string;
  onNamaChange: (value: string) => void;
  lokasi?: string | null;
  onLokasiChange?: (value: string) => void;
  onVendorMatch?: (vendor: CmtVendor | null) => void;
}) {
  const id = useId();
  const known = findCmtVendor(vendors, nama);
  const sorted = vendorsByRecent(vendors, recent);
  const isListed = (name: string) =>
    sorted.slice(0, SHOWN).some((v) => v.nama === findCmtVendor(vendors, name)?.nama);
  const [isOther, setIsOther] = useState(() => nama.trim() !== "" && !isListed(nama));
  const all = isOther || vendors.length === 0;

  function handleNama(value: string) {
    onNamaChange(value);
    const v = findCmtVendor(vendors, value);
    if (v && onLokasiChange) onLokasiChange(v.lokasi ?? "");
    if (onVendorMatch) onVendorMatch(v);
  }

  return (
    <div className="space-y-3">
      <ChoiceChips
        label="Vendor"
        options={(all ? sorted : sorted.slice(0, SHOWN)).map((v) => ({
          value: v.nama,
          label: v.nama,
        }))}
        value={known ? [known.nama] : []}
        onToggle={(name) => handleNama(known?.nama === name ? "" : name)}
      />
      {!all && (
        <button type="button" onClick={() => setIsOther(true)} className={choiceChipClass(false)}>
          Vendor lain
        </button>
      )}
      {all && (
        <div>
          <label htmlFor={`${id}-nama`} className={fieldLabelClass}>
            Nama vendor
          </label>
          <input
            id={`${id}-nama`}
            value={nama}
            onChange={(e) => handleNama(e.target.value)}
            placeholder="Ketik nama vendor baru"
            autoComplete="off"
            className={fieldInputClass}
          />
          {nama.trim() && !known && (
            <p className="mt-2 font-body text-sm text-aurum-text-muted">
              Vendor baru, otomatis kesimpan.
            </p>
          )}
        </div>
      )}
      {onLokasiChange && nama.trim() && (
        <div>
          <label htmlFor={`${id}-lokasi`} className={fieldLabelClass}>
            Lokasi vendor, nggak ikut dicetak
          </label>
          <input
            id={`${id}-lokasi`}
            value={lokasi ?? ""}
            onChange={(e) => onLokasiChange(e.target.value)}
            placeholder="Kampung Cideng, Gg. Mawar 3"
            className={fieldInputClass}
          />
        </div>
      )}
    </div>
  );
}
