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
    <div className="bg-aurum-surface-raised border border-aurum-border px-3 py-2.5 space-y-0.5">
      <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.1em]">
        {label}
      </p>
      <p className={`font-body text-base leading-tight ${accent ?? "text-aurum-text"}`}>{value}</p>
      {sub && <p className="text-[10px] text-aurum-text-muted/70">{sub}</p>}
    </div>
  );
}
