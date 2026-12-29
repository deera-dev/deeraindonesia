import { Button, ChoiceChips } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { FieldHint, Label, Textarea } from "../../../shared/components/ui/Field";
import { PhotoSlot } from "../../../shared/components/ui/PhotoSlot";
import { usePhotoUpload } from "../../../shared/lib/usePhotoUpload";
import {
  ASPECT_OPTIONS,
  COST_PER_IMAGE,
  formatRp,
  MAX_PROMPT_LENGTH,
  REFERENCE_SLOTS,
  readyReferences,
  useStartFreeform,
} from "../hooks";

export interface FreeformDraft {
  prompt: string;
  references: (string | null)[];
}

export const emptyDraft = (): FreeformDraft => ({
  prompt: "",
  references: Array.from({ length: REFERENCE_SLOTS }, () => null),
});

export function FreeformForm({
  busy,
  draft,
  onPrompt,
  onReference,
  onStarted,
}: {
  busy: boolean;
  draft: FreeformDraft;
  onPrompt: (prompt: string) => void;
  onReference: (index: number, url: string | null) => void;
  onStarted: (id: string) => void;
}) {
  const { prompt, references } = draft;
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const { start, starting } = useStartFreeform();
  const { upload, isUploading } = usePhotoUpload((key, url) => onReference(Number(key), url));

  async function handleGenerate() {
    const ok = await confirmDialog({
      title: "Generate 1 gambar?",
      description: `Perkiraan biaya ${formatRp(COST_PER_IMAGE)}, dipotong dari saldo fal.ai.`,
      confirmLabel: "Ya, generate",
    });
    if (!ok) return;
    try {
      const id = await start({
        prompt: prompt.trim(),
        referenceImageUrls: readyReferences(references),
        aspectRatio,
      });
      onStarted(id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Generate gagal dimulai. Coba lagi.");
    }
  }

  return (
    <section
      aria-label="Bikin gambar"
      className="flex flex-col gap-4 rounded-[22px] bg-aurum-surface p-3.5"
    >
      <div>
        <Label htmlFor="freeform-prompt">Deskripsi gambar</Label>
        <Textarea
          id="freeform-prompt"
          rows={5}
          maxLength={MAX_PROMPT_LENGTH}
          value={prompt}
          onChange={(e) => onPrompt(e.target.value)}
          placeholder="Contoh: poster minimalis kopi hitam di atas meja kayu, cahaya pagi dari jendela, gaya majalah"
          className="bg-aurum-surface-raised"
        />
        <FieldHint className="text-sm">Bahasa Inggris biasanya lebih tepat.</FieldHint>
      </div>
      <ChoiceChips
        label="Rasio gambar"
        options={ASPECT_OPTIONS}
        value={[aspectRatio]}
        onToggle={setAspectRatio}
      />
      <div>
        <p className="mb-1 text-sm font-bold text-aurum-text-muted">
          Foto referensi, boleh kosong, maksimal {REFERENCE_SLOTS}
        </p>
        <div className="grid grid-cols-4 gap-2">
          {references.map((value, i) => (
            <PhotoSlot
              key={`ref-${i + 1}`}
              className="aspect-[3/4] h-auto w-full"
              label={`Foto ${i + 1}`}
              name={`Referensi ${i + 1}`}
              value={value}
              uploading={isUploading(String(i))}
              onFiles={([file]) => file && upload(String(i), file)}
              onClear={() => onReference(i, null)}
            />
          ))}
        </div>
      </div>
      <div>
        <Button
          type="button"
          variant="highlight"
          className="w-full sm:w-auto"
          loading={starting}
          disabled={!prompt.trim() || busy}
          onClick={handleGenerate}
        >
          {!starting && <Sparkles className="h-4 w-4" aria-hidden="true" />}
          Generate
        </Button>
        {busy && (
          <p className="mt-2 text-sm text-aurum-text-muted">
            Tunggu gambar yang sedang dibuat selesai dulu.
          </p>
        )}
      </div>
    </section>
  );
}
