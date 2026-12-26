import type { LucideIcon } from "lucide-react";
import { Card } from "../../../shared/components/ui/Card";

export function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-aurum-accent/10 text-aurum-accent">
        <Icon className="h-5 w-5" />
      </div>
      <div className="text-sm text-aurum-text-muted">{label}</div>
      <div className="mt-1 font-display text-2xl text-aurum-text">{value}</div>
    </Card>
  );
}
