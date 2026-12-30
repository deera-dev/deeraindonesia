import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { FieldHint, Input, Label, Textarea } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { useCreateBackgroundPreset, useUpdateBackgroundPreset } from "../hooks";
import { type BackgroundPreset, parseTags } from "../schema";

/** Adds a background, or changes the given one. */
export function BackgroundForm({
  preset,
  onDone,
}: {
  preset?: BackgroundPreset;
  onDone: () => void;
}) {
  const createPreset = useCreateBackgroundPreset();
  const updatePreset = useUpdateBackgroundPreset();
  const [name, setName] = useState(preset?.name ?? "");
  const [prompt, setPrompt] = useState(preset?.prompt_fragment ?? "");
  const [mood, setMood] = useState(preset?.mood_tags.join(", ") ?? "");
  const [warna, setWarna] = useState(preset?.warna_affinity.join(", ") ?? "");
  const [kategori, setKategori] = useState(preset?.cocok_untuk_kategori.join(", ") ?? "");
  const [referenceUrl, setReferenceUrl] = useState(preset?.reference_image_url ?? null);
  const [saving, setSaving] = useState(false);
  const ready = !!name.trim() && !!prompt.trim();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    const input = {
      name: name.trim(),
      prompt_fragment: prompt.trim(),
      reference_image_url: referenceUrl,
      mood_tags: parseTags(mood),
      warna_affinity: parseTags(warna),
      cocok_untuk_kategori: parseTags(kategori),
    };
    setSaving(true);
    try {
      if (preset) {
        await updatePreset({ id: preset.id, patch: input });
        toast.success("Gaya diperbarui");
      } else {
        await createPreset(input);
        toast.success(`Background "${input.name}" ditambahkan`);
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
      <div className="lg:row-span-2">
        <ImageUploadField
          label="Foto referensi"
          folder="background-presets"
          value={referenceUrl}
          onChange={setReferenceUrl}
          aspect="aspect-video"
        />
      </div>
      <div>
        <Label htmlFor="bg-name">Nama</Label>
        <Input
          id="bg-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="mis. Lounge Butik Marmer Emas"
        />
      </div>
      <div>
        <Label htmlFor="bg-prompt">Deskripsi (dipakai sebagai prompt)</Label>
        <Textarea
          id="bg-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="mis. lounge butik mewah dengan lantai marmer putih urat emas"
          rows={3}
        />
      </div>
      <div>
        <Label htmlFor="bg-mood">Mood tags</Label>
        <Input
          id="bg-mood"
          value={mood}
          onChange={(e) => setMood(e.target.value)}
          placeholder="hangat, mewah"
        />
      </div>
      <div>
        <Label htmlFor="bg-warna">Cocok warna produk</Label>
        <Input
          id="bg-warna"
          value={warna}
          onChange={(e) => setWarna(e.target.value)}
          placeholder="HITAM, MAROON, NAVY"
        />
      </div>
      <div>
        <Label htmlFor="bg-kategori">Kategori</Label>
        <Input
          id="bg-kategori"
          value={kategori}
          onChange={(e) => setKategori(e.target.value)}
          placeholder="gamis, syari"
        />
        <FieldHint>
          Mood, warna, dan kategori boleh lebih dari satu, pisahkan dengan koma.
        </FieldHint>
      </div>
      <Button
        type="submit"
        variant="highlight"
        className="lg:col-span-2"
        loading={saving}
        disabled={!ready}
      >
        {preset ? "Simpan" : "Simpan Background"}
      </Button>
    </form>
  );
}
