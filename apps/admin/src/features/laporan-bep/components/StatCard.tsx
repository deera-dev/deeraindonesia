import type { ReactNode } from "react";

export default function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl bg-aurum-surface-raised px-3 py-2.5 font-body">
      <p className="text-sm font-semibold leading-snug text-aurum-text-muted">{label}</p>
      <p
        className={`text-[17px] font-extrabold leading-snug tabular-nums break-words ${accent ?? "text-aurum-text"}`}
      >
        {value}
      </p>
      {sub && <p className="text-sm text-aurum-text-muted">{sub}</p>}
    </div>
  );
}
