import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  icon: Icon,
  children,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  children?: ReactNode;
}) {
  return (
    <div className="aurum-tile aurum-tile--plain flex flex-col gap-1">
      <span className="flex items-center gap-2 text-sm font-bold">
        <Icon className="h-4 w-4 text-aurum-text-muted" aria-hidden="true" />
        {label}
      </span>
      <span className="font-display text-3xl leading-tight">{value}</span>
      {children}
    </div>
  );
}
