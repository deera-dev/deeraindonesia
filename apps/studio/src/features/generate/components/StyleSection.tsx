import { ChoiceChips, GroupLabel, PhotoGrid, PhotoTile } from "@deera/shared/components/aurum";
import { PinCheckbox } from "../../../shared/components/ui/PinCheckbox";
import { useAccessoryPresets, useBackgroundPresets } from "../../presets";
import { BACKGROUND_MODE_OPTIONS, type GenerateFormApi } from "../hooks";

const CATEGORY_LABELS: Record<string, string> = {
  tas: "Tas",
  kalung: "Kalung",
  cincin: "Cincin",
  anting: "Anting",
};

export function StyleSection({ api }: { api: GenerateFormApi }) {
  const { form } = api;
  const { presets: backgrounds } = useBackgroundPresets();
  const { presets: accessories } = useAccessoryPresets();
  const activeBackgrounds = backgrounds.filter((p) => p.is_active);
  const activeAccessories = accessories.filter((p) => p.is_active);

  return (
    <div className="pt-3">
      <ChoiceChips
        label="Background"
        options={BACKGROUND_MODE_OPTIONS}
        value={[form.backgroundMode]}
        onToggle={api.setBackgroundMode}
      />
      {form.backgroundMode === "preset" &&
        (activeBackgrounds.length === 0 ? (
          <p className="mt-3 text-sm text-aurum-text-muted">
            Belum ada gaya aktif. Tambah di Bahan Foto, Gaya.
          </p>
        ) : (
          <PhotoGrid className="mt-3">
            {activeBackgrounds.map((p) => (
              <PhotoTile
                key={p.id}
                photo={p.reference_image_url}
                title={p.name}
                pressed={form.backgroundPresetId === p.id}
                selected={form.backgroundPresetId === p.id}
                onOpen={() => api.setBackgroundPreset(p.id)}
              />
            ))}
          </PhotoGrid>
        ))}

      <GroupLabel>Aksesoris, boleh kosong</GroupLabel>
      {activeAccessories.length === 0 ? (
        <p className="px-1 text-sm text-aurum-text-muted">Belum ada aksesoris aktif.</p>
      ) : (
        <PhotoGrid>
          {activeAccessories.map((a) => {
            const on = form.accessoryPresetIds.includes(a.id);
            return (
              <PhotoTile
                key={a.id}
                photo={a.reference_image_url}
                title={a.name}
                meta={CATEGORY_LABELS[a.category] ?? a.category}
                pressed={on}
                selected={on}
                onOpen={() => api.toggleAccessory(a.id)}
              />
            );
          })}
        </PhotoGrid>
      )}

      <PinCheckbox className="mt-4" checked={form.usePin} onChange={api.setUsePin} />
    </div>
  );
}
