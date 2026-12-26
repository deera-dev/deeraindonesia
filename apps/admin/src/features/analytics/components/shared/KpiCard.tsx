import { memo, type ReactNode } from "react";

interface KpiCardProps {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  hint?: ReactNode;
  accent?: boolean;
  warn?: boolean;
}

function KpiCard({ label, value, sub, hint, accent, warn }: KpiCardProps) {
  return (
    <div className="bg-aurum-surface border border-aurum-border p-3 sm:p-4 min-w-0 flex flex-col gap-1">
      <p className="text-[10px] sm:text-xs font-editorial tracking-[0.12em] sm:tracking-[0.15em] uppercase text-aurum-text-muted leading-[1.15] break-words">
        {label}
      </p>
      <p
        className={`text-2xl sm:text-3xl font-bold leading-tight break-words ${
          accent ? "text-aurum-accent" : warn ? "text-amber-500" : "text-aurum-text"
        }`}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-aurum-text-muted leading-snug break-words">{sub}</p>}
      {hint && (
        <p className="text-[11px] text-aurum-text-muted leading-snug break-words mt-0.5">{hint}</p>
      )}
    </div>
  );
}

export default memo(KpiCard);
