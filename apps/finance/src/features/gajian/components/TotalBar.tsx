import { fmtRp } from "../../../shared/lib/format";

export default function TotalBar({
  label,
  value,
}: {
  label: string;
  value: number | string | null | undefined;
}) {
  return (
    <div className="bg-aurum-accent-soft border border-aurum-accent px-4 py-3 flex items-center justify-between gap-2">
      <span className="font-body text-xs tracking-[0.15em] uppercase text-aurum-text">{label}</span>
      <span className="font-body tabular-nums text-aurum-accent text-lg">{fmtRp(value)}</span>
    </div>
  );
}
