import { OneLineChips } from "@deera/shared/components/aurum";
import type { Kesan } from "../schema";

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
}

export const KESAN_OPTIONS: ChoiceOption<Kesan | "">[] = [
  { value: "", label: "Belum tahu" },
  { value: "tertarik", label: "Tertarik" },
  { value: "belum_tertarik", label: "Belum tertarik" },
];

export default function ChoicePills<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <span className="block text-sm font-semibold font-body text-aurum-text mb-1.5">{label}</span>
      <OneLineChips
        mode="pressed"
        label={label}
        value={value}
        onChange={onChange}
        items={options.map((o) => ({ value: o.value, label: o.label }))}
      />
    </div>
  );
}
