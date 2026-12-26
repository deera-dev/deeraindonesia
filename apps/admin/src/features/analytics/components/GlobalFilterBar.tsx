import { useProducts } from "@deera/shared/features/products/hooks";
import { LOCATION_LABELS, LOCATIONS } from "@deera/shared/lib/marketDay";
import { DATE_PRESETS } from "../constants";
import { useAnalyticsFilter } from "../hooks";

export default function GlobalFilterBar() {
  const { filter, datePreset, setDateRange, setLocation, setKode, setDatePreset } =
    useAnalyticsFilter();
  const { products } = useProducts();

  return (
    <div className="border-t border-aurum-border px-4 py-2.5 flex flex-col gap-2 md:px-8">
      <div className="flex border border-aurum-border">
        {DATE_PRESETS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setDatePreset(key)}
            aria-pressed={datePreset === key}
            className={`flex-1 py-1.5 font-editorial text-[10px] sm:text-xs tracking-[0.1em] uppercase transition border-r last:border-r-0 border-aurum-border ${
              datePreset === key
                ? "bg-aurum-accent text-aurum-on-accent"
                : "text-aurum-text-muted hover:text-aurum-text bg-aurum-surface"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {datePreset === "custom" && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <input
            type="date"
            value={filter.fromDate}
            max={filter.toDate}
            onChange={(e) => setDateRange(e.target.value, filter.toDate)}
            className="flex-1 min-w-[132px] bg-aurum-bg border border-aurum-border px-2 py-1.5 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent transition"
          />
          <span className="text-aurum-text-muted text-xs flex-shrink-0">—</span>
          <input
            type="date"
            value={filter.toDate}
            min={filter.fromDate}
            onChange={(e) => setDateRange(filter.fromDate, e.target.value)}
            className="flex-1 min-w-[132px] bg-aurum-bg border border-aurum-border px-2 py-1.5 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent transition"
          />
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <select
          value={filter.location ?? ""}
          onChange={(e) => setLocation(e.target.value || null)}
          className="flex-1 min-w-[130px] px-3 py-1.5 text-xs font-semibold tracking-wide border border-aurum-border bg-aurum-surface text-aurum-text focus:outline-none focus:border-aurum-accent transition cursor-pointer"
        >
          <option value="">Semua Market</option>
          {LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {(LOCATION_LABELS as Record<string, string>)[loc] ?? loc}
            </option>
          ))}
        </select>

        <select
          value={filter.kode ?? ""}
          onChange={(e) => setKode(e.target.value || null)}
          className="flex-1 min-w-[130px] px-3 py-1.5 text-xs font-semibold tracking-wide border border-aurum-border bg-aurum-surface text-aurum-text focus:outline-none focus:border-aurum-accent transition cursor-pointer"
        >
          <option value="">Semua Produk</option>
          {(products ?? []).map((p) => (
            <option key={p.kode} value={p.kode}>
              {p.kode} — {p.nama}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
