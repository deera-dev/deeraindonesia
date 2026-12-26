import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles } from "lucide-react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import {
  buildPayload,
  estimate,
  formatRp,
  type GenerateFormApi,
  missingSteps,
  useHasBackPose,
  useStartGenerate,
} from "../hooks";
import { Section } from "./Section";

export function SummarySection({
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
  const missing = missingSteps(form, hasBackPose);

  async function handleGenerate() {
    const ok = await confirmDialog({
      title: `Generate ${photos} foto sekarang?`,
      description: `Perkiraan biaya ${formatRp(cost)}, dipotong dari saldo fal.ai. Proses berjalan beberapa menit.`,
      confirmLabel: "Ya, generate",
    });
    if (!ok) return;
    try {
      const { generationSetId } = await start(buildPayload(form));
      toast.success("Generate dimulai. Foto muncul satu per satu.");
      onStarted(generationSetId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Generate foto gagal dimulai. Coba lagi.");
    }
  }

  return (
    <Section title="Ringkasan Set Foto">
      <p className="text-sm text-aurum-text">
        Akan dibuat <span className="text-aurum-accent-hover">{photos} foto</span> (perkiraan biaya{" "}
        <span className="text-aurum-accent-hover">{formatRp(cost)}</span>).
      </p>
      <p className="mt-1 text-xs text-aurum-text-muted">
        Foto utama + tampak belakang, ditambah 2 foto untuk tiap seri warna yang sudah ada fotonya.
      </p>
      {missing.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 text-sm text-aurum-danger">
          {missing.map((m) => (
            <li key={m}>• {m}</li>
          ))}
        </ul>
      )}
      <Button
        type="button"
        size="lg"
        className="mt-4"
        loading={starting}
        disabled={missing.length > 0}
        onClick={handleGenerate}
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        Generate
      </Button>
    </Section>
  );
}
