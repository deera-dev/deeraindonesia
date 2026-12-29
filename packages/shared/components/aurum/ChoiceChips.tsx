import type { ReactNode } from "react";

export const choiceChipClass = (on: boolean) =>
  `inline-flex items-center gap-1.5 min-h-11 px-4 rounded-full border font-body text-sm font-bold transition disabled:opacity-40 ${
    on
      ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
      : "bg-aurum-surface border-aurum-border-strong text-aurum-text hover:border-aurum-accent"
  }`;

export const fieldLabelClass = "block font-body text-sm font-bold text-aurum-text-muted mb-2";

export const fieldInputClass =
  "w-full min-h-12 px-4 rounded-2xl border border-transparent bg-aurum-surface-raised font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent";

export interface Choice<T extends string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
}

export interface ChoiceChipsProps<T extends string> {
  label: string;
  /** Hide the visible label when a heading already says it. */
  hideLabel?: boolean;
  options: Choice<T>[];
  /** Selected values. Pass one value for a single choice. */
  value: T[];
  onToggle: (value: T) => void;
}

/** Wrapping chips that show every option, in place of a dropdown or checkboxes. */
export function ChoiceChips<T extends string>({
  label,
  hideLabel,
  options,
  value,
  onToggle,
}: ChoiceChipsProps<T>) {
  return (
    <div role="group" aria-label={label}>
      {!hideLabel && (
        <span aria-hidden="true" className={fieldLabelClass}>
          {label}
        </span>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              disabled={o.disabled}
              onClick={() => onToggle(o.value)}
              className={choiceChipClass(on)}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
