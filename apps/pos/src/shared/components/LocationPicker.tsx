import { getMarketLabel, getMarketLocation, LOCATIONS } from "@deera/shared/lib/marketDay";
import { ChevronDown, RotateCcw } from "lucide-react";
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
    <div className="flex items-center min-w-0">
      <label className="relative flex items-center min-w-0">
        <span className="sr-only">Lokasi jualan</span>
        <select
          value={location}
          onChange={(e) => onChange(e.target.value)}
          className={`appearance-none min-h-11 pl-1 pr-7 bg-transparent font-display text-xl font-extrabold rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-aurum-accent cursor-pointer truncate ${
            manual ? "text-aurum-warning" : "text-aurum-text"
          }`}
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
      {manual && (
        <button
          type="button"
          onClick={() => onChange(autoLocation)}
          aria-label={`Diganti manual, kembalikan ke ${getMarketLabel(autoLocation)}`}
          title={`Kembalikan ke ${getMarketLabel(autoLocation)}`}
          className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-warning hover:bg-aurum-surface shrink-0"
        >
          <RotateCcw size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
