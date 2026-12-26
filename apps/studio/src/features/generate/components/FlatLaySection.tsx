import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { type GenerateFormApi, IMAGE_SLOTS } from "../hooks";
import { Section } from "./Section";

export function FlatLaySection({ api }: { api: GenerateFormApi }) {
  return (
    <Section
      title="Foto Flat-Lay Produk"
      hint="Wajib foto depan. Foto lain membantu AI meniru detail baju dengan tepat."
    >
      <div className="flex flex-wrap gap-4">
        {IMAGE_SLOTS.map((slot) => (
          <div key={slot.key} className="w-36">
            <ImageUploadField
              label={slot.label}
              folder="generate-input"
              aspect="aspect-[3/4]"
              required={slot.required}
              value={api.form.productImages[slot.key]}
              onChange={(url) => api.setImage(slot.key, url)}
            />
            {slot.hint && <p className="mt-1 text-[11px] text-aurum-text-muted">{slot.hint}</p>}
          </div>
        ))}
      </div>
    </Section>
  );
}
