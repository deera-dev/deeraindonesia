import type { Kesan } from "../schema";

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  activeClass?: string;
}

export const KESAN_OPTIONS: ChoiceOption<Kesan | "">[] = [
  { value: "", label: "Belum tahu", activeClass: "bg-aurum-text-muted text-aurum-bg" },
  { value: "tertarik", label: "Tertarik", activeClass: "bg-green-600 text-white" },
  { value: "belum_tertarik", label: "Belum tertarik", activeClass: "bg-red-500 text-white" },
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
    <div role="group" aria-label={label}>
      <span className="block text-sm font-semibold font-body text-aurum-text mb-1.5">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value || "kosong"}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`min-h-11 px-4 text-sm font-semibold rounded-full transition ${
              value === o.value
                ? (o.activeClass ?? "bg-aurum-accent text-aurum-on-accent")
                : "bg-aurum-bg text-aurum-text border border-aurum-border"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
