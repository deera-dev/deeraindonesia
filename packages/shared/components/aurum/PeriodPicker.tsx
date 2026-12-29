import { localDateStr } from "../../lib/bepUtils";
import { OneLineChips } from "./Chips";

export type PeriodPreset = "hari-ini" | "7-hari" | "bulan-ini" | "pilih";

export interface Period {
  preset: PeriodPreset;
  from: string;
  to: string;
}

const PRESETS: { value: PeriodPreset; label: string }[] = [
  { value: "hari-ini", label: "Hari ini" },
  { value: "7-hari", label: "7 hari" },
  { value: "bulan-ini", label: "Bulan ini" },
  { value: "pilih", label: "Pilih tanggal" },
];

export function periodRange(preset: PeriodPreset, today: Date = new Date()): Period {
  const to = localDateStr(today);
  if (preset === "7-hari") {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
    return { preset, from: localDateStr(d), to };
  }
  if (preset === "bulan-ini") {
    return { preset, from: localDateStr(new Date(today.getFullYear(), today.getMonth(), 1)), to };
  }
  return { preset, from: to, to };
}

export interface PeriodPickerProps {
  value: Period;
  onChange: (value: Period) => void;
}

export function PeriodPicker({ value, onChange }: PeriodPickerProps) {
  const pick = (preset: PeriodPreset) =>
    onChange(preset === "pilih" ? { ...value, preset } : periodRange(preset));
  const inputCls =
    "h-11 px-3 rounded-lg border border-aurum-border bg-aurum-surface font-body text-base text-aurum-text";

  return (
    <div className="space-y-2">
      <OneLineChips
        mode="pressed"
        label="Periode"
        items={PRESETS}
        value={value.preset}
        onChange={pick}
      />
      {value.preset === "pilih" && (
        <div className="flex flex-wrap items-center gap-2 font-body text-sm text-aurum-text-muted">
          <label className="flex items-center gap-2">
            Dari
            <input
              type="date"
              value={value.from}
              max={value.to}
              onChange={(e) => onChange({ ...value, from: e.target.value })}
              className={inputCls}
            />
          </label>
          <label className="flex items-center gap-2">
            Sampai
            <input
              type="date"
              value={value.to}
              min={value.from}
              onChange={(e) => onChange({ ...value, to: e.target.value })}
              className={inputCls}
            />
          </label>
        </div>
      )}
    </div>
  );
}
