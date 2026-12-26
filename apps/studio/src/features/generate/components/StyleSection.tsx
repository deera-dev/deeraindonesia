import { Label, Select } from "../../../shared/components/ui/Field";
import { cn } from "../../../shared/lib/utils";
import { useAccessoryPresets, useBackgroundPresets } from "../../presets";
import { BACKGROUND_MODE_OPTIONS, type GenerateFormApi } from "../hooks";
import { Section } from "./Section";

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
  const categories = [...new Set(activeAccessories.map((a) => a.category))];
  const modeHint = BACKGROUND_MODE_OPTIONS.find((o) => o.value === form.backgroundMode)?.hint;

  return (
    <Section title="Background & Aksesoris">
      <div className="mb-4 flex flex-wrap gap-4">
        <div className="w-56">
          <Label htmlFor="generate-bg-mode">Background</Label>
          <Select
            id="generate-bg-mode"
            value={form.backgroundMode}
            onChange={(e) => api.setBackgroundMode(e.target.value as typeof form.backgroundMode)}
          >
            {BACKGROUND_MODE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
          {modeHint && <p className="mt-1 text-xs text-aurum-text-muted">{modeHint}</p>}
        </div>
        {form.backgroundMode === "preset" && (
          <div className="w-56">
            <Label htmlFor="generate-bg-preset">Gaya</Label>
            {activeBackgrounds.length === 0 ? (
              <p className="text-sm text-aurum-text-muted">
                Belum ada gaya background aktif. Tambah di Bahan Foto &gt; Gaya.
              </p>
            ) : (
              <Select
                id="generate-bg-preset"
                value={form.backgroundPresetId}
                onChange={(e) => api.setBackgroundPreset(e.target.value)}
              >
                <option value="">Pilih gaya</option>
                {activeBackgrounds.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            )}
          </div>
        )}
      </div>

      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-aurum-text-muted">
        Aksesoris (opsional)
      </p>
      {activeAccessories.length === 0 ? (
        <p className="text-sm text-aurum-text-muted">Belum ada aksesoris aktif.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {categories.map((cat) => (
            <div key={cat}>
              <p className="mb-1 text-xs text-aurum-text-muted">{CATEGORY_LABELS[cat] ?? cat}</p>
              <div className="flex flex-wrap gap-2">
                {activeAccessories
                  .filter((a) => a.category === cat)
                  .map((a) => {
                    const on = form.accessoryPresetIds.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => api.toggleAccessory(a.id)}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs transition-colors",
                          on
                            ? "border-aurum-accent bg-aurum-accent/10 text-aurum-accent-hover"
                            : "border-aurum-border text-aurum-text-muted hover:text-aurum-text",
                        )}
                      >
                        {a.name}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}
