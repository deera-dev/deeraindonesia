interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  color?: string;
  onClick?: () => void;
}

export default function StatCard({
  label,
  value,
  sub,
  color = "text-aurum-text",
  onClick,
}: StatCardProps) {
  return (
    <div
      className={`bg-aurum-surface border border-aurum-border p-4 space-y-1 ${onClick ? "cursor-pointer hover:border-aurum-accent transition" : ""}`}
      onClick={onClick}
    >
      <p className="font-body text-[10px] tracking-[0.18em] uppercase text-aurum-text-muted">
        {label}
      </p>
      <p className={`font-body tabular-nums text-xl leading-none ${color}`}>{value}</p>
      {sub && <p className="font-body text-xs text-aurum-text-muted">{sub}</p>}
    </div>
  );
}
