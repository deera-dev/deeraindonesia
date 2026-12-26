import { Button } from "@deera/shared/components/aurum";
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
  onStarted,
}: {
  api: GenerateFormApi;
  onStarted: (setId: string) => void;
}) {
  const { form } = api;
  const hasBackPose = useHasBackPose(form.modelId);
  const { start, starting } = useStartGenerate();
  const { photos, cost } = estimate(form);
  const missing = missingItems(form, hasBackPose);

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

  return (
    <div className="sticky bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-2 flex items-center justify-between gap-3 border-t border-aurum-border bg-aurum-bg/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:bottom-0">
      <p className="min-w-0 text-sm">
        {missing.length > 0 ? (
          <span className="text-aurum-danger">Belum: {missing.join(", ")}</span>
        ) : (
          <span className="text-aurum-text">
            {photos} foto · <span className="text-aurum-accent-hover">{formatRp(cost)}</span>
          </span>
        )}
      </p>
      <Button
        type="button"
        size="lg"
        className="flex-shrink-0"
        loading={starting}
        disabled={missing.length > 0}
        onClick={handleGenerate}
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        Generate
      </Button>
    </div>
  );
}
