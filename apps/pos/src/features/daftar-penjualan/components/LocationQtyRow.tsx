import { getMarketLabel, LOCATIONS } from "@deera/shared/lib/marketDay";
import type { PosLocation, StokBreakdown } from "../../../shared/types";

const btn =
  "w-11 h-11 shrink-0 rounded-full bg-aurum-surface-raised text-aurum-text text-xl font-extrabold leading-none disabled:opacity-30";

/** One small stepper per location that has pieces to give or to take back. */
export default function LocationQtyRow({
  breakdown,
  maxByLoc,
  onChange,
}: {
  breakdown: StokBreakdown[];
  maxByLoc: Record<string, number | undefined>;
  onChange: (location: PosLocation, qty: number) => void;
}) {
  const rows = LOCATIONS.map((loc) => ({
    loc,
    label: getMarketLabel(loc),
    max: maxByLoc[loc] ?? 0,
    qty: breakdown.find((b) => b.location === loc)?.qty ?? 0,
  })).filter((r) => r.max > 0 || r.qty > 0);

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-1 font-body">
      {rows.map(({ loc, label, max, qty }) => (
        <div key={loc} role="group" aria-label={label} className="min-w-0">
          <span className="block text-center text-sm font-semibold text-aurum-text-muted">
            {Number.isFinite(max) ? `${label} · ${max}` : label}
          </span>
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => onChange(loc, Math.max(0, qty - 1))}
              disabled={qty <= 0}
              className={btn}
              aria-label={`Kurangi ${label}`}
            >
              −
            </button>
            <span className="w-6 text-center text-base font-extrabold tabular-nums text-aurum-text">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => onChange(loc, Math.min(max, qty + 1))}
              disabled={qty >= max}
              className={btn}
              aria-label={`Tambah ${label}`}
            >
              +
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
