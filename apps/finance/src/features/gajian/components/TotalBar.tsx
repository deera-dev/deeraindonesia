import { fmtRp } from "../../../shared/lib/format";

export default function TotalBar({
  label,
  value,
}: {
  label: string;
  value: number | string | null | undefined;
}) {
  return (
    <div className="bg-skin-gold border border-skin-bdr-gold px-4 py-3 flex items-center justify-between gap-2">
      <span className="font-editorial text-xs tracking-[0.15em] uppercase text-skin-text2">
        {label}
      </span>
      <span className="font-numeric text-skin-accent-text text-lg">{fmtRp(value)}</span>
    </div>
  );
}
