import { ChevronDown } from "lucide-react";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { PinCheckbox } from "../../../shared/components/ui/PinCheckbox";
import { type GenerateFormApi, IMAGE_SLOTS } from "../hooks";
import { Section } from "./Section";

const MAIN_SLOTS = IMAGE_SLOTS.filter((s) => !s.detail);
const DETAIL_SLOTS = IMAGE_SLOTS.filter((s) => s.detail);

export function FlatLaySection({ api }: { api: GenerateFormApi }) {
  const images = api.form.productImages;
  const detailCount = DETAIL_SLOTS.filter((s) => images[s.key]).length;

  function slot(s: (typeof IMAGE_SLOTS)[number]) {
    return (
      <div key={s.key} className="w-36">
        <ImageUploadField
          label={s.label}
          folder="generate-input"
          aspect="aspect-[3/4]"
          required={s.required}
          value={images[s.key]}
          onChange={(url) => api.setImage(s.key, url)}
        />
        {s.hint && <p className="mt-1 text-[11px] text-aurum-text-muted">{s.hint}</p>}
      </div>
    );
  }

  return (
    <Section title="Foto Flat-Lay">
      <div className="flex flex-wrap gap-4">{MAIN_SLOTS.map(slot)}</div>
      <details className="group mt-4">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm text-aurum-text-muted hover:text-aurum-text">
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
          Foto detail (opsional){detailCount > 0 ? ` · ${detailCount} terisi` : ""}
        </summary>
        <div className="mt-3 flex flex-wrap gap-4">{DETAIL_SLOTS.map(slot)}</div>
      </details>
      <PinCheckbox className="mt-4" checked={api.form.usePin} onChange={api.setUsePin} />
    </Section>
  );
}
