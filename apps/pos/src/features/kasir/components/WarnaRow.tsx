import { NumberStepper } from "@deera/shared/components/aurum";
import { getMarketLabel, LOCATIONS } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import { getEffectiveStokWarna, getStokAllLocations } from "../../../shared/lib/salesUtils";
import type { PosLocation, PosProduct } from "../../../shared/types";
import type { LocationQtyMap } from "../schema";

const stepperValue = (qty: number) => (qty > 0 ? qty : null);

/** Tapping the row adds one piece. With all locations, each one gets its own count. */
export default function WarnaRow({
  product,
  size,
  warna,
  location,
  gabungan,
  selectedWarna,
  breakdown,
  onSetWarna,
  onSetWarnaLoc,
}: {
  product: PosProduct;
  size: string;
  warna: string;
  location: PosLocation;
  gabungan: boolean;
  selectedWarna: Record<string, number>;
  breakdown: LocationQtyMap;
  onSetWarna: (warna: string, qty: number) => void;
  onSetWarnaLoc: (warna: string, location: PosLocation, qty: number) => void;
}) {
  const qty = selectedWarna[warna] ?? 0;
  const [showLocations, setShowLocations] = useState(qty > 0);
  if (qty > 0 && !showLocations) setShowLocations(true);
  const stokByLoc = gabungan ? getStokAllLocations(product, size, warna) : null;
  const stok = stokByLoc
    ? LOCATIONS.reduce((s, l) => s + (stokByLoc[l] ?? 0), 0)
    : getEffectiveStokWarna(product, size, warna, location, selectedWarna);
  const usable = LOCATIONS.filter((l) => (stokByLoc?.[l] ?? 0) > 0 || (breakdown[l] ?? 0) > 0);

  function addOne() {
    if (!stokByLoc) {
      onSetWarna(warna, Math.min(stok, qty + 1));
      return;
    }
    const target = [location, ...LOCATIONS.filter((l) => l !== location)].find(
      (l) => (breakdown[l] ?? 0) < (stokByLoc[l] ?? 0),
    );
    if (target) onSetWarnaLoc(warna, target, (breakdown[target] ?? 0) + 1);
  }

  return (
    <div className="py-0.5">
      <div className="flex items-center gap-2 min-h-12">
        <button
          type="button"
          onClick={addOne}
          disabled={qty >= stok}
          aria-label={`Tambah satu ${warna}, ${stok > 0 ? `stok ${stok}` : "habis"}`}
          className="flex-1 min-w-0 min-h-12 flex items-center justify-between gap-2 text-left font-body text-[15px] font-bold text-aurum-text disabled:cursor-not-allowed"
        >
          <span className="min-w-0 break-words">
            <span className={stok <= 0 ? "opacity-50" : ""}>{warna}</span>{" "}
            <span
              className={`text-sm font-semibold tabular-nums ${stok <= 0 ? "text-aurum-danger" : "text-aurum-text-muted"}`}
            >
              {stok <= 0 ? "habis" : `stok ${stok}`}
            </span>
          </span>
          {gabungan && stok > 0 && (
            <span className="shrink-0 w-11 text-center text-lg font-extrabold tabular-nums">
              {qty || "+"}
            </span>
          )}
        </button>
        {!gabungan && (stok > 0 || qty > 0) && (
          <NumberStepper
            label={warna}
            value={stepperValue(qty)}
            max={Math.max(stok, qty)}
            offersAll
            onChange={(n) => onSetWarna(warna, n ?? 0)}
          />
        )}
      </div>
      {gabungan &&
        showLocations &&
        usable.map((loc) => {
          const locStok = stokByLoc?.[loc] ?? 0;
          const locQty = breakdown[loc] ?? 0;
          return (
            <div key={loc} className="flex items-center gap-2 pl-3 min-h-12">
              <span className="flex-1 min-w-0 font-body text-sm font-semibold tabular-nums text-aurum-text-muted">
                {getMarketLabel(loc)}, stok {locStok}
              </span>
              <NumberStepper
                label={`${warna} ${getMarketLabel(loc)}`}
                value={stepperValue(locQty)}
                max={Math.max(locStok, locQty)}
                offersAll
                onChange={(n) => onSetWarnaLoc(warna, loc, n ?? 0)}
              />
            </div>
          );
        })}
    </div>
  );
}
