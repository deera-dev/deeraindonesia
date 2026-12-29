import {
  useBackgroundPresets,
  useDeleteBackgroundPreset,
  useUpdateBackgroundPreset,
} from "../hooks";
import { BackgroundForm } from "./BackgroundForm";
import { PresetSection } from "./PresetSection";
import { PresetTile } from "./PresetTile";

export function BackgroundPresetsSection() {
  const { presets, loading } = useBackgroundPresets();
  const updatePreset = useUpdateBackgroundPreset();
  const deletePreset = useDeleteBackgroundPreset();
  const activeCount = presets.filter((p) => p.is_active).length;

  return (
    <PresetSection
      noun="Background"
      summary={`${activeCount} aktif dari ${presets.length}, target 15 sampai 20`}
      loading={loading}
      empty={presets.length === 0}
      form={(close) => <BackgroundForm onDone={close} />}
    >
      {presets.map((p) => (
        <PresetTile
          key={p.id}
          preset={p}
          meta={`dipakai ${p.use_count}x`}
          details={p.warna_affinity.length > 0 ? `warna ${p.warna_affinity.join(", ")}` : undefined}
          form={(close) => <BackgroundForm preset={p} onDone={close} />}
          onToggleActive={() => updatePreset({ id: p.id, patch: { is_active: !p.is_active } })}
          onDelete={() => deletePreset(p.id)}
        />
      ))}
    </PresetSection>
  );
}
