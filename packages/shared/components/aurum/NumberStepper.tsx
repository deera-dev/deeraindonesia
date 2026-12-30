import { NumberField } from "./NumberField";

export interface NumberStepperProps {
  /** null shows the placeholder: nothing typed yet. */
  value: number | null;
  onChange: (next: number | null) => void;
  /** Names the item, e.g. "Hitam". Buttons read "Tambah Hitam". */
  label: string;
  min?: number;
  max?: number;
  placeholder?: string;
  changed?: boolean;
  disabled?: boolean;
  onEnter?: () => void;
  inputId?: string;
  /** Offers the maximum on the number pad, for taking everything there is. */
  offersAll?: boolean;
}

const btn =
  "w-11 h-11 shrink-0 rounded-full bg-aurum-surface-raised text-aurum-text text-xl font-extrabold leading-none disabled:opacity-30";

export function NumberStepper({
  value,
  onChange,
  label,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  placeholder = "0",
  changed,
  disabled,
  onEnter,
  inputId,
  offersAll,
}: NumberStepperProps) {
  const base = value ?? (Number.parseInt(placeholder, 10) || 0);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  return (
    <div role="group" aria-label={label} className="shrink-0 inline-flex items-center gap-1">
      <button
        type="button"
        aria-label={`Kurangi ${label}`}
        disabled={disabled || base <= min}
        onClick={() => onChange(clamp(base - 1))}
        className={btn}
      >
        −
      </button>
      <NumberField
        id={inputId}
        kind="integer"
        aria-label={`Jumlah ${label}`}
        disabled={disabled}
        value={value}
        placeholder={placeholder}
        quick={
          offersAll && max > 1 && Number.isFinite(max)
            ? [{ label: `Semua ${max.toLocaleString("id-ID")}`, value: max }]
            : undefined
        }
        onFocus={(e) => e.target.select()}
        onChange={(raw) => onChange(raw === "" ? null : clamp(Number(raw)))}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || !onEnter) return;
          e.preventDefault();
          onEnter();
        }}
        className={`w-12 h-11 rounded-xl border border-transparent bg-transparent text-center font-body text-base font-extrabold tabular-nums placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent ${
          changed ? "text-aurum-warning" : "text-aurum-text"
        }`}
      />
      <button
        type="button"
        aria-label={`Tambah ${label}`}
        disabled={disabled || base >= max}
        onClick={() => onChange(clamp(base + 1))}
        className={btn}
      >
        +
      </button>
    </div>
  );
}
