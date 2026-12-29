import { NumberField } from "@deera/shared/components/aurum";
import { inputCls, linkCls } from "../../../shared/lib/format";
import ManualTersimpan from "./ManualTersimpan";

interface ManualSectionProps {
  open: boolean;
  onToggle: () => void;
  value: string;
  onChange: (v: string) => void;
  saved: number;
  /** Closing removes the amount. Without it, closing only hides the field. */
  cancelable?: boolean;
}

export default function ManualSection({
  open,
  onToggle,
  value,
  onChange,
  saved,
  cancelable,
}: ManualSectionProps) {
  const label = cancelable
    ? open
      ? "− Batalkan Tambahan Manual"
      : "+ Tambahan Manual"
    : "Tambahan Manual";
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={`${linkCls} min-h-11`}
      >
        {label}
      </button>
      {open && (
        <div className="space-y-1.5">
          <NumberField
            kind="money"
            aria-label="Nominal tambahan manual"
            {...(cancelable ? { min: 0 } : { allowNegative: true })}
            value={value}
            onChange={onChange}
            placeholder={saved !== 0 ? `↩ ${saved}` : "Rp 0"}
            className={inputCls}
          />
          <ManualTersimpan jumlah={saved} />
        </div>
      )}
    </div>
  );
}
