import { formatBadgeCount } from "../nav";

export default function NavCount({ count, className = "" }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={`min-w-[18px] h-[18px] px-1 rounded-full bg-aurum-warning text-aurum-on-accent text-[10px] font-bold leading-none flex items-center justify-center ${className}`}
    >
      {formatBadgeCount(count)}
    </span>
  );
}
