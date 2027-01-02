import { NumberField } from "@deera/shared/components/aurum";
import { useId, useState } from "react";
import { labelCls } from "../../../shared/lib/format";

interface ColorPcsProps {
  colors: string[];
  pcs: Record<string, string>;
  onChange: (color: string, pcs: string) => void;
  /** Pcs of a color that are in this person's pay already. */
  already: (color: string) => number;
}

const pcsCls =
  "w-[88px] min-h-12 px-3 rounded-2xl border border-transparent bg-aurum-surface-raised text-center font-body text-base font-extrabold tabular-nums text-aurum-text placeholder:font-semibold placeholder:text-aurum-text-muted outline-none focus:border-aurum-accent transition";

/** Every color of the code with its own pcs, so one code is added in one go. */
export default function ColorPcs({ colors, pcs, onChange, already }: ColorPcsProps) {
  const id = useId();
  const [last, setLast] = useState("");
  return (
    <div>
      <h3 className={labelCls}>Berapa pcs per warna?</h3>
      <ul className="divide-y divide-aurum-border">
        {colors.map((color, i) => {
          const before = already(color);
          return (
            <li key={color} className="flex items-center justify-between gap-3 py-2">
              <label htmlFor={`${id}-${i}`} className="flex-1 min-w-0 font-body">
                <span className="block text-base font-bold leading-snug text-aurum-text break-words">
                  {color}
                </span>
                {before > 0 && (
                  <span className="block text-sm font-semibold leading-snug text-aurum-warning">
                    Sudah ada {before} pcs
                  </span>
                )}
              </label>
              <NumberField
                id={`${id}-${i}`}
                kind="integer"
                min={0}
                value={pcs[color] ?? ""}
                quick={
                  Number(last) > 0
                    ? [{ label: `Sama, ${last} pcs`, value: Number(last) }]
                    : undefined
                }
                onChange={(v) => onChange(color, v)}
                onBlur={(e) => {
                  if (Number(e.target.value) > 0) setLast(pcs[color] ?? "");
                }}
                placeholder="0"
                className={pcsCls}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
