import { memo, type ReactNode } from "react";

export type MetricValue = number | string | null | undefined;

interface LeaderboardProps {
  items?: readonly object[];
  labelKey?: string;
  valueFormatter?: (v: MetricValue) => ReactNode;
  emptyMessage?: string;
  valueClassName?: (v: MetricValue) => string;
  mono?: boolean;
}

function Leaderboard({
  items = [],
  labelKey = "kode",
  valueFormatter = (v: MetricValue) => v,
  emptyMessage = "Belum ada data.",
  valueClassName,
  mono = true,
}: LeaderboardProps) {
  if (!items.length) {
    return <p className="text-sm text-aurum-text-muted text-center py-5">{emptyMessage}</p>;
  }

  return (
    <div className="bg-aurum-surface border border-aurum-border divide-y divide-aurum-border">
      {(items as readonly Record<string, unknown>[]).map((item, i) => (
        <div
          key={`${String(item[labelKey] ?? item.pelangganId ?? i)}-${i}`}
          className="flex items-center justify-between gap-3 px-3 py-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-aurum-bg text-aurum-text-muted text-[10px] font-bold flex items-center justify-center">
              {i + 1}
            </span>
            <span
              className={`text-sm text-aurum-text break-words ${mono ? "font-mono" : "font-semibold"}`}
            >
              {String(item[labelKey] ?? "")}
            </span>
          </div>
          <span
            className={`flex-shrink-0 text-sm font-bold break-words text-right ${
              valueClassName ? valueClassName(item.value as MetricValue) : "text-aurum-accent"
            }`}
          >
            {valueFormatter(item.value as MetricValue)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default memo(Leaderboard);
