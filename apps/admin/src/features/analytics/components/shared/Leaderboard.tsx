import { memo, type ReactNode } from "react";

export type MetricValue = number | string | null | undefined;

interface LeaderboardProps {
  items?: readonly object[];
  labelKey?: string;
  valueFormatter?: (v: MetricValue) => ReactNode;
  emptyMessage?: string;
  valueClassName?: (v: MetricValue) => string;
  mono?: boolean;
  /** Draws every row's size against the biggest one. For amounts, not for averages or changes. */
  bars?: boolean;
  /** Makes every row a button that gives back its label. */
  onPick?: (label: string) => void;
}

function Leaderboard({
  items = [],
  labelKey = "kode",
  valueFormatter = (v: MetricValue) => v,
  emptyMessage = "Belum ada data.",
  valueClassName,
  mono = true,
  bars = false,
  onPick,
}: LeaderboardProps) {
  if (!items.length) {
    return <p className="text-sm text-aurum-text-muted text-center py-5">{emptyMessage}</p>;
  }

  const rows = items as readonly Record<string, unknown>[];
  const biggest = Math.max(0, ...rows.map((r) => Math.abs(Number(r.value) || 0)));

  return (
    <div className="rounded-[22px] bg-aurum-surface divide-y divide-aurum-border">
      {rows.map((item, i) => {
        const label = String(item[labelKey] ?? "");
        const key = `${String(item[labelKey] ?? item.pelangganId ?? i)}-${i}`;
        const value = Number(item.value) || 0;
        const row = (
          <>
            <span className="flex items-center justify-between gap-3">
              <span
                className={`flex items-center gap-2.5 min-w-0 ${mono ? "lg:flex-shrink-0" : ""}`}
              >
                <span className="flex-shrink-0 min-w-6 h-6 rounded-full bg-aurum-bg text-aurum-text-muted text-sm font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <span
                  className={`text-sm text-aurum-text break-words ${mono ? "font-mono" : "font-semibold"} ${onPick ? "underline underline-offset-4" : ""}`}
                >
                  {label}
                </span>
              </span>
              <span
                className={`flex-shrink-0 text-sm font-bold break-words text-right ${mono ? "lg:flex-shrink" : ""} ${
                  valueClassName ? valueClassName(item.value as MetricValue) : "text-aurum-accent"
                }`}
              >
                {valueFormatter(item.value as MetricValue)}
              </span>
            </span>
            {bars && biggest > 0 && (
              <span
                aria-hidden="true"
                className="mt-2 block h-2.5 rounded-full bg-aurum-surface-raised"
              >
                <span
                  data-testid="bar"
                  className={`block h-full rounded-full ${value < 0 ? "bg-aurum-danger" : i === 0 ? "bg-aurum-lime" : "bg-aurum-border-strong"}`}
                  style={{
                    width: `${(Math.abs(value) / biggest) * 100}%`,
                    minWidth: value ? 4 : 0,
                  }}
                />
              </span>
            )}
          </>
        );
        const rowClass = "block px-4 py-3";
        return onPick ? (
          <button
            key={key}
            type="button"
            onClick={() => onPick(label)}
            className={`${rowClass} w-full text-left`}
          >
            {row}
          </button>
        ) : (
          <div key={key} className={rowClass}>
            {row}
          </div>
        );
      })}
    </div>
  );
}

export default memo(Leaderboard);
