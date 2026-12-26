import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { FieldHint, Label, Select, Textarea } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import {
  ASPECT_OPTIONS,
  COST_PER_IMAGE,
  formatRp,
  MAX_PROMPT_LENGTH,
  REFERENCE_SLOTS,
  readyReferences,
  useStartFreeform,
} from "../hooks";

const SLOTS = Array.from({ length: REFERENCE_SLOTS }, (_, i) => i);

export function FreeformForm({
  busy,
  onStarted,
}: {
  busy: boolean;
  onStarted: (id: string) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [references, setReferences] = useState<(string | null)[]>(SLOTS.map(() => null));
  const { start, starting } = useStartFreeform();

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
    <Card>
      <CardHeader>
        <CardTitle>Prompt</CardTitle>
      </CardHeader>
      <CardBody className="flex flex-col gap-4">
        <div>
          <Label htmlFor="freeform-prompt">Deskripsi gambar</Label>
          <Textarea
            id="freeform-prompt"
            rows={5}
            maxLength={MAX_PROMPT_LENGTH}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Contoh: poster minimalis kopi hitam di atas meja kayu, cahaya pagi dari jendela, gaya majalah"
          />
          <FieldHint>Bahasa apa saja bisa, tapi bahasa Inggris biasanya lebih tepat.</FieldHint>
        </div>
        <div className="max-w-xs">
          <Label htmlFor="freeform-aspect">Rasio gambar</Label>
          <Select
            id="freeform-aspect"
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value)}
          >
            {ASPECT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <p className="mb-1 text-sm text-aurum-text">
            Foto referensi (opsional, maks {REFERENCE_SLOTS})
          </p>
          <FieldHint className="mb-2 mt-0">
            Kosongkan kalau mau gambar dari teks saja, atau lampirkan foto sebagai acuan.
          </FieldHint>
          <div className="flex flex-wrap gap-3">
            {SLOTS.map((i) => (
              <div key={i} className="w-24">
                <ImageUploadField
                  label={`Referensi ${i + 1}`}
                  folder="freeform"
                  value={references[i] ?? null}
                  onChange={(url) => setReferences((all) => all.map((r, j) => (j === i ? url : r)))}
                />
              </div>
            ))}
          </div>
        </div>
        <Button
          type="button"
          className="self-start"
          loading={starting}
          disabled={!prompt.trim() || busy}
          onClick={handleGenerate}
        >
          {!starting && <Sparkles className="h-4 w-4" />}
          Generate
        </Button>
        {busy && (
          <p className="text-xs text-aurum-text-muted">
            Tunggu gambar yang sedang dibuat selesai dulu.
          </p>
        )}
      </CardBody>
    </Card>
  );
}
