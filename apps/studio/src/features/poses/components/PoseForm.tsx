import { Button, ChoiceChips } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { Input, Label, Textarea } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { useCreatePose, useUpdatePose } from "../hooks";
import { type AiPose, type PoseSource, SOURCE_OPTIONS } from "../schema";

/** Adds a pose to a model, or changes the given one. */
export function PoseForm({
  modelId,
  pose,
  onDone,
}: {
  modelId: string;
  pose?: AiPose;
  onDone: () => void;
}) {
  const createPose = useCreatePose();
  const updatePose = useUpdatePose();
  const [name, setName] = useState(pose?.name ?? "");
  const [description, setDescription] = useState(pose?.description ?? "");
  const [source, setSource] = useState<PoseSource>(pose?.source ?? "vendor_archive");
  const [referenceUrl, setReferenceUrl] = useState(pose?.reference_image_url ?? null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !referenceUrl) return;
    const input = {
      name: name.trim(),
      description: description.trim() || null,
      source,
      reference_image_url: referenceUrl,
    };
    setSaving(true);
    try {
      if (pose) {
        await updatePose({ id: pose.id, patch: input });
        toast.success("Pose diperbarui");
      } else {
        await createPose({ model_id: modelId, ...input });
        toast.success(`Pose "${input.name}" ditambahkan`);
      }
      onDone();
    } catch (err) {
      const fallback = pose ? "Gagal memperbarui pose" : "Gagal menambah pose";
      toast.error(err instanceof Error ? err.message : fallback);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="w-36">
        <ImageUploadField
          label="Foto Pose"
          folder="poses"
          value={referenceUrl}
          onChange={setReferenceUrl}
          aspect="aspect-[3/4]"
          required
        />
      </div>
      <div>
        <Label htmlFor="pose-name">Nama Pose</Label>
        <Input
          id="pose-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="mis. Berdiri depan, tangan di pinggang"
        />
      </div>
      <ChoiceChips
        label="Sumber Foto"
        options={SOURCE_OPTIONS}
        value={[source]}
        onToggle={setSource}
      />
      <div>
        <Label htmlFor="pose-desc">Catatan, boleh kosong</Label>
        <Textarea
          id="pose-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="mis. cocok untuk produk gamis longgar"
          rows={2}
        />
      </div>
      <Button
        type="submit"
        variant="highlight"
        loading={saving}
        disabled={!name.trim() || !referenceUrl}
      >
        {pose ? "Simpan" : "Tambah Pose"}
      </Button>
    </form>
  );
}
