import { ChoiceChips, NumberField } from "@deera/shared/components/aurum";
import { useState } from "react";
import { inputCls } from "../../../shared/lib/format";
import type { NumLike } from "../schema";

const OTHER = "lain";
const text = (n: number) => n.toLocaleString("id-ID");

interface UpahChipsProps {
  label: string;
  value: NumLike;
  marks: number[];
  /** Range for a typed wage. */
  min: number;
  max: number;
  /** A rate worth offering besides the marks, e.g. the last one paid. */
  extra?: number | null;
  onChange: (v: number) => void;
}

export default function UpahChips({
  label,
  value,
  marks,
  min,
  max,
  extra,
  onChange,
}: UpahChipsProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const current = Number(value) || 0;
  const rates = new Set(marks);
  if (extra) rates.add(extra);
  if (typed === null && current > 0) rates.add(current);

  return (
    <div className="space-y-2">
      <ChoiceChips
        label={label}
        options={[
          ...[...rates].sort((a, b) => a - b).map((n) => ({ value: String(n), label: text(n) })),
          { value: OTHER, label: "Lain" },
        ]}
        value={[typed === null ? String(current) : OTHER]}
        onToggle={(v) => {
          if (v === OTHER) {
            setTyped((t) => (t === null ? "" : null));
            return;
          }
          setTyped(null);
          onChange(Number(v));
        }}
      />
      {typed !== null && (
        <NumberField
          kind="money"
          aria-label={`${label} lain`}
          autoFocus
          min={min}
          max={max}
          value={typed}
          onChange={(v) => {
            setTyped(v);
            if (v !== "") onChange(Number(v));
          }}
          placeholder={`${text(min)} sampai ${text(max)}`}
          className={inputCls}
        />
      )}
    </div>
  );
}
