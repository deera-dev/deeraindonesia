import { type Choice, ChoiceChips, PhotoGrid, PhotoTile } from "@deera/shared/components/aurum";
import { useBackgroundPresets } from "../../presets";
import { type RegenerateBackground, recommendedPresetId } from "../hooks";

const MODES: Choice<RegenerateBackground["mode"]>[] = [
  { value: "auto", label: "Otomatis" },
  { value: "preset", label: "Pilih Gaya" },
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
      <ChoiceChips
        label="Background"
        options={MODES}
        value={[value.mode]}
        onToggle={(mode) => mode !== value.mode && pickMode(mode)}
      />
      {value.mode === "preset" && (
        <PhotoGrid className="mt-3">
          {active.map((p) => (
            <PhotoTile
              key={p.id}
              photo={p.reference_image_url}
              title={p.name}
              label={p.id === recommended ? "Disarankan" : undefined}
              pressed={value.presetId === p.id}
              selected={value.presetId === p.id}
              onOpen={() => onChange({ mode: "preset", presetId: p.id })}
            />
          ))}
        </PhotoGrid>
      )}
    </div>
  );
}
