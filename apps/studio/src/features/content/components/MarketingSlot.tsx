import { toast } from "@deera/shared/features/toast/hooks";
import { Loader2, Wand2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/ui/Button";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { Label, Textarea } from "../../../shared/components/ui/Field";
import {
  COST_PER_IMAGE,
  formatRp,
  useFreeformResult,
  useStartMarketingPhoto,
} from "../../freeform";
import type { SceneDraft } from "../hooks";

export function MarketingSlot({
  index,
  sourceUrl,
  draft,
  onChange,
  onUse,
}: {
  index: number;
  sourceUrl: string;
  draft: SceneDraft | undefined;
  onChange: (scene: string) => void;
  onUse: (url: string) => void;
}) {
  const [jobId, setJobId] = useState<string | null>(null);
  const { startMarketing, startingMarketing } = useStartMarketingPhoto();
  const { result, error } = useFreeformResult(jobId);
  const scene = draft?.scene ?? "";
  const running = !!jobId && !error && (!result || result.status === "processing");
  const outputUrl = result?.status === "completed" ? result.output_image_url : null;

  async function handleGenerate() {
    const ok = await confirmDialog({
      title: "Buat foto marketing?",
      description: `Perkiraan biaya ${formatRp(COST_PER_IMAGE)}, dipotong dari saldo fal.ai. Wajah dan baju model tetap sama, suasananya yang berubah.`,
      confirmLabel: "Ya, buat",
    });
    if (!ok) return;
    try {
      setJobId(await startMarketing({ sourceImageUrl: sourceUrl, sceneDescription: scene }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Foto marketing gagal dimulai. Coba lagi.");
    }
  }

  return (
    <div className="flex gap-3 rounded-lg border border-border p-2">
      <img
        src={outputUrl ?? sourceUrl}
        alt={`Foto ${index + 1}`}
        className="h-28 w-20 shrink-0 rounded object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Label htmlFor={`marketing-scene-${index}`}>
          Arahan suasana foto {index + 1}
          {draft?.label ? ` · ${draft.label}` : ""}
        </Label>
        <Textarea
          id={`marketing-scene-${index}`}
          rows={3}
          maxLength={1000}
          value={scene}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Dalam bahasa Inggris, mis. walking through a sunlit courtyard at a family gathering"
        />
        {running && (
          <p className="flex items-center gap-2 text-xs text-text-faint">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Sedang dibuat, biasanya 20 sampai 60 detik.
          </p>
        )}
        {error && <p className="text-xs text-danger">Status foto gagal dicek. Coba buat lagi.</p>}
        {result?.status === "failed" && (
          <p className="text-xs text-danger">
            Foto gagal dibuat. {result.error_message ?? "Coba buat lagi."}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            loading={startingMarketing}
            disabled={!scene.trim() || running}
            onClick={handleGenerate}
          >
            {!startingMarketing && <Wand2 className="h-3.5 w-3.5" />}
            {outputUrl ? "Buat Ulang" : "Buat Foto"}
          </Button>
          {outputUrl && (
            <Button type="button" size="sm" onClick={() => onUse(outputUrl)}>
              Pakai Foto Ini
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
