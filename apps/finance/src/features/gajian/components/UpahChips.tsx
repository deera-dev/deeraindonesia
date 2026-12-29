import { ChoiceChips, NumberField } from "@deera/shared/components/aurum";
import { useId, useRef, useState } from "react";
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
  /** The value is only a default that nobody picked yet, so no chip is pressed. */
  unpicked?: boolean;
  /** `unpicked` is true when a typed wage is taken back and the old default returns. */
  onChange: (v: number, unpicked: boolean) => void;
}

export default function UpahChips({
  label,
  value,
  marks,
  min,
  max,
  extra,
  unpicked = false,
  onChange,
}: UpahChipsProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const before = useRef({ wage: 0, unpicked: false });
  const hintId = useId();
  const current = Number(value) || 0;
  const inRange = (v: string) => v !== "" && Number(v) >= min && Number(v) <= max;
  const invalid = typed !== null && typed !== "" && !inRange(typed);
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
        value={typed !== null ? [OTHER] : unpicked ? [] : [String(current)]}
        onToggle={(v) => {
          if (v === OTHER) {
            before.current = { wage: current, unpicked };
            setTyped((t) => (t === null ? "" : null));
            return;
          }
          setTyped(null);
          onChange(Number(v), false);
        }}
      />
      {typed !== null && (
        <div className="space-y-1.5">
          <NumberField
            kind="money"
            aria-label={`${label} lain`}
            aria-describedby={hintId}
            aria-invalid={invalid}
            autoFocus
            min={min}
            max={max}
            value={typed}
            onChange={(v) => {
              setTyped(v);
              const next = inRange(v) ? { wage: Number(v), unpicked: false } : before.current;
              if (next.wage !== current || next.unpicked !== unpicked) {
                onChange(next.wage, next.unpicked);
              }
            }}
            placeholder={`${text(min)} sampai ${text(max)}`}
            className={inputCls}
          />
          <p
            id={hintId}
            className={`font-body text-sm font-semibold ${
              invalid ? "text-aurum-danger" : "text-aurum-text-muted"
            }`}
          >
            {invalid && `Upahnya harus ${text(min)} sampai ${text(max)}. `}
            {!inRange(typed) && `Yang dipakai masih ${text(current)}.`}
          </p>
        </div>
      )}
    </div>
  );
}
