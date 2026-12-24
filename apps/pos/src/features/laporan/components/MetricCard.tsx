import type { ReactNode } from "react";

const COLOR_MAP: Record<string, string | undefined> = {
  gold: "text-skin-accent-text",
  green: "text-green-600",
  orange: "text-orange-500",
  red: "text-red-500",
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
    <div className="bg-skin-card border-2 border-skin-bdr p-4">
      <p className="text-sm text-skin-text2 tracking-[0.1em] uppercase mb-2 font-medium">{label}</p>
      <p className={`text-2xl leading-none font-semibold ${COLOR_MAP[color] ?? COLOR_MAP.gold}`}>
        {value}
      </p>
      {sub && <p className="text-sm text-skin-text2 mt-1.5">{sub}</p>}
    </div>
  );
}
