import { ChoiceChips, NumberField } from "@deera/shared/components/aurum";
import { amountCls, fmtRp, fmtSingkat, labelCls } from "../../../shared/lib/format";

interface JumlahCepatProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  amounts: number[];
  /** Offers the whole amount as "Lunasi". */
  all?: number;
  max?: number;
  placeholder?: string;
}

/** Amount in big figures, with the usual ones a tap away. */
export default function JumlahCepat({
  id,
  label,
  value,
  onChange,
  amounts,
  all,
  max,
  placeholder = "0",
}: JumlahCepatProps) {
  const options = amounts
    .filter((n) => all === undefined || n < all)
    .map((n) => ({ value: String(n), label: fmtSingkat(n) }));
  if (all) options.push({ value: String(all), label: `Lunasi ${fmtRp(all)}` });
  return (
    <div className="space-y-2">
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <div className="flex items-baseline gap-2 font-body text-aurum-text-muted">
        <span className="text-[22px] font-extrabold">Rp</span>
        <NumberField
          id={id}
          kind="money"
          min={1}
          max={max}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={amountCls}
        />
      </div>
      <ChoiceChips
        label={`${label}, pilihan cepat`}
        hideLabel
        options={options}
        value={[value]}
        onToggle={onChange}
      />
    </div>
  );
}
