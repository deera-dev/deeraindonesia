import {
  choiceChipClass,
  fieldInputClass,
  fieldLabelClass,
  NumberField,
} from "@deera/shared/components/aurum";
import { type ReactNode, useId } from "react";

export const cardCls = "bg-aurum-surface rounded-[22px] p-4 space-y-4";
export const headingCls = "font-body text-base font-extrabold";
export const mutedCls = "font-body text-sm font-semibold text-aurum-text-muted";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={fieldLabelClass}>
        {label}
      </label>
      {children(id)}
      {hint && <p className={`mt-1.5 ${mutedCls}`}>{hint}</p>}
    </div>
  );
}

/** An amount with its usual values one tap away. */
export function MoneyChoice({
  label,
  value,
  presets,
  onChange,
}: {
  label: string;
  value: number;
  presets: { value: number; label: string }[];
  onChange: (v: number) => void;
}) {
  return (
    <Field label={label}>
      {(id) => (
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.value}
              type="button"
              aria-pressed={value === p.value}
              aria-label={`${label} ${p.label}`}
              onClick={() => onChange(p.value)}
              className={choiceChipClass(value === p.value)}
            >
              {p.label}
            </button>
          ))}
          <div className="flex-1 min-w-[7.5rem]">
            <NumberField
              id={id}
              kind="money"
              min={0}
              value={value}
              onChange={(v) => onChange(Number(v))}
              className={fieldInputClass}
            />
          </div>
        </div>
      )}
    </Field>
  );
}

export function MoneyLine({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 font-body text-sm">
      <span className="min-w-0 font-semibold text-aurum-text-muted">{label}</span>
      <span className="shrink-0 font-bold tabular-nums">{value}</span>
    </div>
  );
}
