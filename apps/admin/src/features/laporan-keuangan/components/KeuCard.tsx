import type { ReactNode } from "react";

export default function KeuCard({
  label,
  value,
  sub,
  color,
}: {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  color?: string;
}) {
  const valueColor =
    color === "gold"
      ? "text-aurum-accent"
      : color === "green"
        ? "text-aurum-success"
        : color === "red"
          ? "text-aurum-danger"
          : "text-aurum-text";

  return (
    <div className="bg-aurum-surface border border-transparent px-4 py-4 lg:rounded-[22px]">
      <p className="text-xs text-aurum-text-muted font-semibold mb-1">{label}</p>
      <p className={`text-xl font-bold leading-tight ${valueColor}`}>{value}</p>
      {sub && <p className="text-xs text-aurum-text-muted mt-1">{sub}</p>}
    </div>
  );
}
