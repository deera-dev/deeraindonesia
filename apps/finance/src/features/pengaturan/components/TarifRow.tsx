import { NumberField } from "@deera/shared/components/aurum";
import { useId } from "react";
import { fmtRp, inputCls } from "../../../shared/lib/format";

interface TarifRowProps {
  label: string;
  value: number | string;
  /** The rate the app came with. */
  initial: number;
  changed: boolean;
  onChange: (value: string) => void;
}

/** One rate per row. The first rate only shows when it is not the current one. */
export default function TarifRow({ label, value, initial, changed, onChange }: TarifRowProps) {
  const id = useId();
  const differs = (Number(value) || 0) !== initial;
  return (
    <div className="flex items-center gap-3 py-2">
      <label htmlFor={id} className="flex-1 min-w-0 font-body">
        <span className="block text-base font-bold leading-snug text-aurum-text">{label}</span>
        {(changed || differs) && (
          <span className="block text-sm font-semibold text-aurum-text-muted">
            {changed && <span className="text-aurum-warning">Belum disimpan</span>}
            {changed && differs && ", "}
            {differs && `awalnya ${fmtRp(initial)}`}
          </span>
        )}
      </label>
      <span className="shrink-0 flex items-center gap-2 font-body text-sm font-bold text-aurum-text-muted">
        Rp
        <NumberField
          id={id}
          kind="money"
          min={0}
          value={value}
          onChange={onChange}
          className={`${inputCls.replace("w-full", "w-28")} text-right font-bold tabular-nums`}
        />
      </span>
    </div>
  );
}
