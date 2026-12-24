import type { ReactNode } from "react";

const COLOR_MAP: Record<string, string | undefined> = {
  gold: "text-aurum-accent",
  green: "text-aurum-success",
  orange: "text-orange-500",
  red: "text-aurum-danger",
};

export default function MetricCard({
  label,
  value,
  sub,
  color = "gold",
}: {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  color?: string;
}) {
  return (
    <div className="bg-aurum-surface border-2 border-aurum-border p-4">
      <p className="text-sm text-aurum-text tracking-[0.1em] uppercase mb-2 font-medium">{label}</p>
      <p className={`text-2xl leading-none font-semibold ${COLOR_MAP[color] ?? COLOR_MAP.gold}`}>
        {value}
      </p>
      {sub && <p className="text-sm text-aurum-text mt-1.5">{sub}</p>}
    </div>
  );
}
