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
    <div className="sticky bottom-[calc(var(--aurum-nav-h,0px)+0.5rem)] z-20 mt-2 flex items-center justify-between gap-3 rounded-[var(--radius-lg)] bg-aurum-dock py-2 pr-2 pl-5 text-white shadow-[var(--shadow-md)] md:bottom-4">
      <p className="min-w-0 text-sm">
        {missing.length > 0 ? (
          <span className="text-white/80">
            Belum: {missing[0]}
            {missing.length > 1 ? ` +${missing.length - 1}` : ""}
          </span>
        ) : (
          <span className="font-bold">
            {photos} foto · <span className="text-aurum-lime">{formatRp(cost)}</span>
          </span>
        )}
      </p>
      <Button
        type="button"
        variant="highlight"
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
