import type { BahanItemRow } from "../schema";
import { daysUntil } from "../utils";

export default function JTBadge({
  jatuh_tempo,
  status_bayar,
}: Pick<BahanItemRow, "jatuh_tempo" | "status_bayar">) {
  if (status_bayar === "lunas")
    return (
      <span className="text-[10px] font-semibold px-2 py-0.5 bg-aurum-success-soft text-aurum-success ">
        Lunas
      </span>
    );
  if (!jatuh_tempo) return null;
  const d = daysUntil(jatuh_tempo);
  if (d < 0)
    return (
      <span className="text-[10px] font-semibold px-2 py-0.5 bg-aurum-danger-soft text-aurum-danger ">
        Lewat {Math.abs(d)}h
      </span>
    );
  if (d <= 30)
    return (
      <span className="text-[10px] font-semibold px-2 py-0.5 bg-aurum-warning-soft text-aurum-warning ">
        {d}h lagi
      </span>
    );
  return (
    <span className="text-[10px] px-2 py-0.5 bg-aurum-surface-raised text-aurum-text-muted">
      {d}h lagi
    </span>
  );
}
