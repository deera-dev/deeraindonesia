import { useAccessoryPresets, useDeleteAccessoryPreset, useUpdateAccessoryPreset } from "../hooks";
import { ACCESSORY_CATEGORIES } from "../schema";
import { AccessoryForm } from "./AccessoryForm";
import { PresetSection } from "./PresetSection";
import { PresetTile } from "./PresetTile";

export function AccessoryPresetsSection() {
  const { presets, loading } = useAccessoryPresets();
  const updatePreset = useUpdateAccessoryPreset();
  const deletePreset = useDeleteAccessoryPreset();
  const activeCount = presets.filter((p) => p.is_active).length;

  return (
    <PresetSection
      noun="Aksesoris"
      summary={`${activeCount} aktif dari ${presets.length}`}
      loading={loading}
      empty={presets.length === 0}
      form={(close) => <AccessoryForm onDone={close} />}
    >
      {presets.map((p) => (
        <PresetTile
          key={p.id}
          preset={p}
          meta={ACCESSORY_CATEGORIES.find((c) => c.value === p.category)?.label}
          form={(close) => <AccessoryForm preset={p} onDone={close} />}
          onToggleActive={() => updatePreset({ id: p.id, patch: { is_active: !p.is_active } })}
          onDelete={() => deletePreset(p.id)}
        />
      ))}
    </PresetSection>
  );
}
