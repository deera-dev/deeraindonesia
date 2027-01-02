import { fmtRp } from "../../../shared/lib/format";
import type { summarizeFinishingItems } from "../utils";

export default function FinishingHitungan({
  breakdown: b,
}: {
  breakdown: ReturnType<typeof summarizeFinishingItems>;
}) {
  const lines: [string, number][] = [
    [`Finishing, ${b.totalPcs} pcs`, b.totalFinishingBiaya],
    [`Kancing, ${b.totalKancingQty} buah`, b.totalKancingBiaya],
    [`Lubang, ${b.totalLubangQty} buah`, b.totalLubangBiaya],
  ];
  const shown = lines.filter(([, value]) => value > 0);
  if (shown.length === 0) return null;
  return (
    <dl className="rounded-2xl bg-aurum-surface-raised px-4 py-3 font-body text-sm font-semibold">
      {shown.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 py-0.5">
          <dt className="text-aurum-text-muted">{label}</dt>
          <dd className="tabular-nums text-aurum-text">{fmtRp(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
