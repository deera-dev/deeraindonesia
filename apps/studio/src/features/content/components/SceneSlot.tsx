import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Loader2, Wand2 } from "lucide-react";
import { useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { Label, Textarea } from "../../../shared/components/ui/Field";
import { COST_PER_IMAGE, formatRp, useFreeformResult } from "../../freeform";
import type { SceneDraft } from "../hooks";

export function SceneSlot({
  id,
  label,
  previewUrl,
  draft,
  confirmTitle,
  onChange,
  onStart,
  onUse,
  disabled = false,
}: {
  disabled?: boolean;
  id: string;
  label: string;
  previewUrl: string | null;
  draft: SceneDraft | undefined;
  confirmTitle: string;
  onChange: (scene: string) => void;
  onStart: (scene: string) => Promise<string>;
  onUse: (url: string) => void;
}) {
  const [jobId, setJobId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const { result, error } = useFreeformResult(jobId);
  const scene = draft?.scene ?? "";
  const running = !!jobId && !error && (!result || result.status === "processing");
  const outputUrl = result?.status === "completed" ? result.output_image_url : null;
  const shownUrl = outputUrl ?? previewUrl;

  async function handleGenerate() {
    const ok = await confirmDialog({
      title: confirmTitle,
      description: `Perkiraan biaya ${formatRp(COST_PER_IMAGE)}, dipotong dari saldo fal.ai. Wajah dan baju model tetap sama, suasananya yang berubah.`,
      confirmLabel: "Ya, buat",
    });
    if (!ok) return;
    setStarting(true);
    try {
      setJobId(await onStart(scene));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Foto gagal dimulai. Coba lagi.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="flex gap-3 rounded-[var(--radius-sm)] bg-aurum-surface p-3">
      {shownUrl ? (
        <img
          src={cldUrl(shownUrl, { width: 160 })}
          alt={label}
          className="h-28 w-20 shrink-0 rounded object-cover"
        />
      ) : (
        <div className="h-28 w-20 shrink-0 rounded-[10px] border-2 border-dashed border-aurum-border-strong" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Label htmlFor={id}>
          {label}
          {draft?.label ? ` · ${draft.label}` : ""}
        </Label>
        <Textarea
          id={id}
          rows={3}
          maxLength={1000}
          value={scene}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Dalam bahasa Inggris, mis. walking through a sunlit courtyard at a family gathering"
        />
        {running && (
          <p className="flex items-center gap-2 text-xs text-aurum-text-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Sedang dibuat, biasanya 20 sampai 60 detik.
          </p>
        )}
        {error && (
          <p className="text-xs text-aurum-danger">Status foto gagal dicek. Coba buat lagi.</p>
        )}
        {result?.status === "failed" && (
          <p className="text-xs text-aurum-danger">
            Foto gagal dibuat. {result.error_message ?? "Coba buat lagi."}
          </p>
        )}
        <div className="grid grid-cols-1 gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-full"
            loading={starting}
            disabled={disabled || !scene.trim() || running}
            onClick={handleGenerate}
          >
            {!starting && <Wand2 className="h-3.5 w-3.5" />}
            {outputUrl ? "Buat Ulang" : "Buat Foto"}
          </Button>
          {outputUrl && (
            <Button type="button" size="sm" className="w-full" onClick={() => onUse(outputUrl)}>
              Pakai Foto Ini
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
