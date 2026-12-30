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
    <div className="bg-aurum-surface border border-transparent rounded-[22px] p-3.5 sm:p-4 min-w-0 flex flex-col gap-1">
      <p className="text-sm font-bold text-aurum-text-muted leading-[1.15] break-words">{label}</p>
      <p
        className={`text-2xl sm:text-3xl lg:text-[26px] font-extrabold leading-tight tabular-nums break-words ${
          accent ? "text-aurum-accent" : warn ? "text-amber-500" : "text-aurum-text"
        }`}
      >
        {value}
      </p>
      {sub && <p className="text-sm text-aurum-text-muted leading-snug break-words">{sub}</p>}
      {hint && (
        <p className="text-sm text-aurum-text-muted leading-snug break-words mt-0.5">{hint}</p>
      )}
    </div>
  );
}

export default memo(KpiCard);
