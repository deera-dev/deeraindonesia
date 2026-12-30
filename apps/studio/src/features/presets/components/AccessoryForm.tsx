import { Button, ChoiceChips } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { Input, Label, Textarea } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { useCreateAccessoryPreset, useUpdateAccessoryPreset } from "../hooks";
import { ACCESSORY_CATEGORIES, type AccessoryCategory, type AccessoryPreset } from "../schema";

/** Adds an accessory, or changes the given one. */
export function AccessoryForm({
  preset,
  onDone,
}: {
  preset?: AccessoryPreset;
  onDone: () => void;
}) {
  const createPreset = useCreateAccessoryPreset();
  const updatePreset = useUpdateAccessoryPreset();
  const [category, setCategory] = useState<AccessoryCategory>(preset?.category ?? "tas");
  const [name, setName] = useState(preset?.name ?? "");
  const [prompt, setPrompt] = useState(preset?.prompt_fragment ?? "");
  const [referenceUrl, setReferenceUrl] = useState(preset?.reference_image_url ?? null);
  const [saving, setSaving] = useState(false);
  const ready = !!name.trim() && !!prompt.trim();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    const input = {
      category,
      name: name.trim(),
      prompt_fragment: prompt.trim(),
      reference_image_url: referenceUrl,
    };
    setSaving(true);
    try {
      if (preset) {
        await updatePreset({ id: preset.id, patch: input });
        toast.success("Gaya diperbarui");
      } else {
        await createPreset(input);
        toast.success(`Aksesoris "${input.name}" ditambahkan`);
      }
      onDone();
    } catch (err) {
      const fallback = preset ? "Gagal memperbarui gaya" : "Gagal menambah gaya";
      toast.error(err instanceof Error ? err.message : fallback);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6"
    >
      <div className="w-36 lg:row-span-3">
        <ImageUploadField
          label="Foto referensi"
          folder="accessory-presets"
          value={referenceUrl}
          onChange={setReferenceUrl}
          aspect="aspect-square"
        />
      </div>
      <ChoiceChips
        label="Kategori"
        options={ACCESSORY_CATEGORIES}
        value={[category]}
        onToggle={setCategory}
      />
      <div>
        <Label htmlFor="acc-name">Nama</Label>
        <Input
          id="acc-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="mis. Clutch Beludru Emas"
        />
      </div>
      <div>
        <Label htmlFor="acc-prompt">Deskripsi (dipakai sebagai prompt)</Label>
        <Textarea
          id="acc-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="mis. clutch kecil beludru hitam dengan aksen rantai emas"
          rows={2}
        />
      </div>
      <Button
        type="submit"
        variant="highlight"
        className="lg:col-span-2"
        loading={saving}
        disabled={!ready}
      >
        {preset ? "Simpan" : "Simpan Aksesoris"}
      </Button>
    </form>
  );
}
