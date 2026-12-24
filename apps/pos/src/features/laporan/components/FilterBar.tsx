import { useEffect, useRef, useState } from "react";
import { localDateStr } from "../../../shared/lib/localDate";

const FILTERS: { key: string; label: string }[] = [
  { key: "today", label: "Hari Ini" },
  { key: "week", label: "7 Hari" },
  { key: "month", label: "Bulan Ini" },
  { key: "year", label: "Tahun Ini" },
  { key: "custom", label: "Tanggal..." },
  { key: "range", label: "Rentang..." },
];

function getLabel(filter: string, customDate: string, rangeFrom: string, rangeTo: string) {
  if (filter === "custom" && customDate) {
    return new Date(customDate + "T00:00:00").toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  if (filter === "range" && rangeFrom && rangeTo) {
    const fmt = (d: string) =>
      new Date(d + "T00:00:00").toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      });
    return `${fmt(rangeFrom)} → ${fmt(rangeTo)}`;
  }
  return FILTERS.find((f) => f.key === filter)?.label ?? "Filter";
}

export default function FilterBar({
  filter,
  customDate,
  rangeFrom,
  rangeTo,
  onFilter,
  onDateChange,
  onRangeChange,
}: {
  filter: string;
  customDate: string;
  rangeFrom: string;
  rangeTo: string;
  onFilter: (filter: string) => void;
  onDateChange: (date: string) => void;
  onRangeChange: (from: string, to: string) => void;
}) {
  const today = localDateStr();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  function selectFilter(key: string) {
    onFilter(key);
    setOpen(false);
  }

  const label = getLabel(filter, customDate, rangeFrom, rangeTo);
  const isCustom = filter === "custom";
  const isRange = filter === "range";

  return (
    <div className="bg-aurum-surface border-b border-aurum-border px-3 pt-3 pb-3 flex-shrink-0">
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setOpen((v) => !v)}
          className={`w-full flex items-center justify-between gap-2 px-4 h-11 border transition text-sm font-semibold ${
            open
              ? "bg-aurum-accent text-aurum-on-accent border-aurum-accent"
              : "bg-aurum-surface-raised text-aurum-text border-aurum-border hover:border-aurum-accent hover:text-aurum-accent"
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="truncate uppercase tracking-[0.08em] text-xs">{label}</span>
          </span>
          <span
            className={`flex-shrink-0 text-xs transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          >
            ▾
          </span>
        </button>

        {open && (
          <div className="absolute top-full left-0 right-0 z-20 mt-1 bg-aurum-surface border border-aurum-border shadow-xl overflow-hidden">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => selectFilter(f.key)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left text-sm transition border-b border-aurum-border last:border-0 ${
                  filter === f.key
                    ? "bg-aurum-accent-soft text-aurum-accent font-semibold"
                    : "text-aurum-text hover:bg-aurum-surface-raised hover:text-aurum-text"
                }`}
              >
                <span className="uppercase tracking-[0.06em] text-xs">{f.label}</span>
                {filter === f.key && (
                  <span className="ml-auto text-aurum-accent font-bold leading-none">✓</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {isCustom && (
        <div className="mt-2 flex items-center gap-2">
          <input
            type="date"
            value={customDate}
            max={today}
            onChange={(e) => onDateChange(e.target.value)}
            className="flex-1 bg-aurum-bg border border-aurum-border px-3 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
          />
          <span className="text-xs text-aurum-text-muted whitespace-nowrap flex-shrink-0">
            {new Date(customDate + "T00:00:00").toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
      )}

      {isRange && (
        <div className="mt-2 flex items-center gap-2">
          <input
            type="date"
            value={rangeFrom}
            max={rangeTo || today}
            onChange={(e) => onRangeChange(e.target.value, rangeTo)}
            className="flex-1 bg-aurum-bg border border-aurum-border px-3 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
          />
          <span className="text-xs text-aurum-text-muted flex-shrink-0 font-bold">→</span>
          <input
            type="date"
            value={rangeTo}
            min={rangeFrom}
            max={today}
            onChange={(e) => onRangeChange(rangeFrom, e.target.value)}
            className="flex-1 bg-aurum-bg border border-aurum-border px-3 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
          />
        </div>
      )}
    </div>
  );
}
