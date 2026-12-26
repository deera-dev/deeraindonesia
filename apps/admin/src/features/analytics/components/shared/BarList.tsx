import type { ReactNode } from "react";

export interface BarListItem {
  label: unknown;
  value: unknown;
}

export default function BarList({
  items = [],
  valueFormatter = (v: number) => v,
  emptyMessage = "Belum ada data.",
}: {
  items?: readonly BarListItem[];
  valueFormatter?: (v: number) => ReactNode;
  emptyMessage?: string;
}) {
  if (!items.length) {
    return <p className="text-sm text-aurum-text-muted text-center py-5">{emptyMessage}</p>;
  }

  const max = Math.max(1, ...items.map((it) => Math.abs(Number(it.value) || 0)));

  return (
    <div className="space-y-2">
      {items.map((it, i) => {
        const value = Number(it.value) || 0;
        const widthPct = (Math.abs(value) / max) * 100;
        return (
          <div key={`${String(it.label)}-${i}`} className="min-w-0">
            <div className="flex items-baseline justify-between gap-2 mb-0.5">
              <span className="text-xs font-semibold text-aurum-text-muted break-words">
                {String(it.label ?? "")}
              </span>
              <span className="flex-shrink-0 text-xs font-bold text-aurum-text">
                {valueFormatter(value)}
              </span>
            </div>
            <div className="h-1.5 bg-aurum-border rounded-sm">
              <div
                className="h-full bg-aurum-accent rounded-sm"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
