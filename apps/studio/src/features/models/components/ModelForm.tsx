import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { Input, Label } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { useCreateModel, useUpdateModel } from "../hooks";
import type { AiModel } from "../schema";

/** Adds a model, or changes the given one. */
export function ModelForm({ model, onDone }: { model?: AiModel; onDone: () => void }) {
  const createModel = useCreateModel();
  const updateModel = useUpdateModel();
  const [name, setName] = useState(model?.name ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(model?.thumbnail_url ?? null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const input = { name: name.trim(), thumbnail_url: thumbnailUrl };
    setSaving(true);
    try {
      if (model) {
        await updateModel({ id: model.id, patch: input });
        toast.success("Model diperbarui");
      } else {
        await createModel(input);
        toast.success(`Model "${input.name}" ditambahkan`);
      }
      onDone();
    } catch (err) {
      const fallback = model ? "Gagal memperbarui model" : "Gagal menambah model";
      toast.error(err instanceof Error ? err.message : fallback);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="w-36">
        <ImageUploadField
          label="Foto"
          folder="models"
          value={thumbnailUrl}
          onChange={setThumbnailUrl}
          aspect="aspect-[3/4]"
        />
      </div>
      <div>
        <Label htmlFor="model-name">Nama Model</Label>
        <Input
          id="model-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="mis. Model A"
        />
      </div>
      <Button type="submit" variant="highlight" loading={saving} disabled={!name.trim()}>
        {model ? "Simpan" : "Tambah Model"}
      </Button>
    </form>
  );
}
