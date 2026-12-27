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
      className={`aurum-tile aurum-tile--plain space-y-1 ${onClick ? "cursor-pointer hover:brightness-[0.98] transition" : ""}`}
      onClick={onClick}
    >
      <p className="font-body text-sm font-bold text-aurum-text-muted">{label}</p>
      <p className={`font-display tabular-nums text-[26px] leading-tight ${color}`}>{value}</p>
      {sub && <p className="font-body text-sm text-aurum-text-muted">{sub}</p>}
    </div>
  );
}
