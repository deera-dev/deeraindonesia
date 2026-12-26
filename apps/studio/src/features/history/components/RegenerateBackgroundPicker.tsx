import { Select } from "../../../shared/components/ui/Field";
import { cn } from "../../../shared/lib/utils";
import { useBackgroundPresets } from "../../presets";
import { type RegenerateBackground, recommendedPresetId } from "../hooks";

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
      <div className="flex max-w-sm gap-2">
        {(["auto", "preset"] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={value.mode === mode}
            onClick={() => pickMode(mode)}
            className={cn(
              "flex-1 rounded-md border px-3 py-1.5 text-sm transition-colors",
              value.mode === mode
                ? "border-aurum-accent/60 bg-aurum-accent/5 text-aurum-text"
                : "border-aurum-border-strong text-aurum-text-muted hover:text-aurum-text",
            )}
          >
            {mode === "auto" ? "Auto" : "Preset"}
          </button>
        ))}
      </div>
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
