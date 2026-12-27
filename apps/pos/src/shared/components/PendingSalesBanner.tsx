import { CloudOff } from "lucide-react";
import { usePendingSalesCount } from "../hooks/usePendingSalesCount";

export default function PendingSalesBanner() {
  const count = usePendingSalesCount();
  if (count === 0) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-2 px-3 py-2 shrink-0 border-b border-aurum-warning/40 bg-aurum-warning-soft text-aurum-warning font-body text-sm font-semibold"
    >
      <CloudOff size={16} aria-hidden className="shrink-0" />
      <span>{count} transaksi belum terkirim</span>
    </div>
  );
}
