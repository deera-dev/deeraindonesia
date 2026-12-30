import { Button, StickyActions } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles } from "lucide-react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import {
  buildPayload,
  estimate,
  formatRp,
  type GenerateFormApi,
  missingItems,
  useHasBackPose,
  useStartGenerate,
} from "../hooks";

export function GenerateBar({
  api,
  uploading = false,
  aside,
  onStarted,
}: {
  api: GenerateFormApi;
  /** A photo is still on its way in. */
  uploading?: boolean;
  /** Stands under the choices on a laptop, beside the photos. */
  aside?: boolean;
  onStarted: (setId: string) => void;
}) {
  const { form } = api;
  const hasBackPose = useHasBackPose(form.modelId);
  const { start, starting } = useStartGenerate();
  const { photos, cost } = estimate(form);
  const missing = missingItems(form, hasBackPose, api.product?.warna ?? []);

  async function handleGenerate() {
    const ok = await confirmDialog({
      title: `Generate ${photos} foto?`,
      description: `Biaya ±${formatRp(cost)} dari saldo fal.ai.`,
      confirmLabel: "Generate",
    });
    if (!ok) return;
    try {
      const { generationSetId } = await start(buildPayload(form));
      api.rememberPick();
      onStarted(generationSetId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Generate gagal dimulai. Coba lagi.");
    }
  }

  const seri = form.seriEntries.filter((e) => e.image).length;
  const filled = seri + (form.productImages.front ? 1 : 0) + (form.productImages.back ? 1 : 0);

  return (
    <StickyActions
      className={
        aside ? "rounded-[22px] !border-t-0" : "-mx-4 mt-3 sm:-mx-6 lg:mx-0 lg:rounded-t-[22px]"
      }
      summary={
        uploading
          ? "Foto masih diupload"
          : missing.length > 0
            ? `Belum: ${missing[0]}${missing.length > 1 ? ` +${missing.length - 1}` : ""}`
            : `${photos} foto hasil`
      }
      total={
        missing.length > 0
          ? filled > 0
            ? `${filled} foto masuk`
            : "Mulai dari foto"
          : formatRp(cost)
      }
    >
      <Button
        type="button"
        variant="highlight"
        className="flex-shrink-0"
        loading={starting}
        disabled={missing.length > 0 || uploading}
        onClick={handleGenerate}
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        Generate
      </Button>
    </StickyActions>
  );
}
