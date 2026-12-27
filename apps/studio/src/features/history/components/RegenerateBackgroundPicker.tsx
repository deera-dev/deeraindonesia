import { type ChipItem, OneLineChips } from "@deera/shared/components/aurum";
import { Select } from "../../../shared/components/ui/Field";
import { useBackgroundPresets } from "../../presets";
import { type RegenerateBackground, recommendedPresetId } from "../hooks";

const MODES: ChipItem<RegenerateBackground["mode"]>[] = [
  { value: "auto", label: "Auto" },
  { value: "preset", label: "Preset" },
];

interface Props {
  value: RegenerateBackground;
  onChange: (value: RegenerateBackground) => void;
}

export function RegenerateBackgroundPicker({ value, onChange }: Props) {
  const { presets } = useBackgroundPresets();
  const active = presets.filter((p) => p.is_active);
  if (active.length === 0) return null;
  const recommended = recommendedPresetId(active);

  function pickMode(mode: RegenerateBackground["mode"]) {
    if (mode === "auto") onChange({ mode: "auto" });
    else if (recommended) onChange({ mode: "preset", presetId: recommended });
  }

  return (
    <div className="mt-3">
      <p className="mb-1 text-sm text-aurum-text">Background</p>
      <OneLineChips
        mode="pressed"
        label="Background"
        items={MODES}
        value={value.mode}
        onChange={pickMode}
      />
      {value.mode === "preset" && (
        <div className="mt-2 max-w-sm">
          <Select
            aria-label="Preset background"
            value={value.presetId}
            onChange={(e) => onChange({ mode: "preset", presetId: e.target.value })}
          >
            {active.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.id === recommended ? " (Direkomendasikan)" : ""}
              </option>
            ))}
          </Select>
        </div>
      )}
    </div>
  );
}
