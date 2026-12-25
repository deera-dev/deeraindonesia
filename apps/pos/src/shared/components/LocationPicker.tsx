import { getMarketLabel, getMarketLocation, LOCATIONS } from "@deera/shared/lib/marketDay";
import { ChevronDown } from "lucide-react";
import type { PosLocation } from "../types";

export default function LocationPicker({
  location,
  onChange,
}: {
  location: PosLocation;
  onChange: (location: PosLocation) => void;
}) {
  const autoLocation = getMarketLocation();
  const manual = location !== autoLocation;

  return (
    <div className="flex items-center gap-2 min-w-0">
      <label className="relative flex items-center min-w-0">
        <span className="sr-only">Lokasi jualan</span>
        <select
          value={location}
          onChange={(e) => onChange(e.target.value)}
          className="appearance-none min-h-[40px] pl-3 pr-8 bg-transparent font-display text-xl text-aurum-text focus:outline-none cursor-pointer truncate"
        >
          {LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {getMarketLabel(loc)}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-2 text-aurum-text-muted"
          aria-hidden="true"
        />
      </label>
      <span
        className={`text-xs font-medium shrink-0 ${manual ? "text-aurum-warning" : "text-aurum-text-muted"}`}
      >
        {manual ? "diganti manual" : "otomatis"}
      </span>
      {manual && (
        <button
          type="button"
          onClick={() => onChange(autoLocation)}
          className="min-h-[36px] px-2 text-xs font-semibold text-aurum-accent hover:underline shrink-0"
        >
          Kembalikan
        </button>
      )}
    </div>
  );
}
