import { Check } from "lucide-react";
import { useEffect } from "react";
import { Label, Select } from "../../../shared/components/ui/Field";
import { cn } from "../../../shared/lib/utils";
import { useModels } from "../../models";
import { usePoses } from "../../poses";
import type { GenerateFormApi } from "../hooks";
import { Section } from "./Section";

export function ModelPoseSection({ api }: { api: GenerateFormApi }) {
  const { form } = api;
  const { models, loading: modelsLoading } = useModels(true);
  const { poses, loading: posesLoading } = usePoses(form.modelId);
  const activePoses = poses.filter((p) => p.is_active);
  const hasBackPose = activePoses.some((p) => p.is_back_view);
  const modelGone = !modelsLoading && !!form.modelId && !models.some((m) => m.id === form.modelId);
  const firstFront = activePoses.find((p) => !p.is_back_view) ?? activePoses[0];
  const poseGone = !!form.poseId && !activePoses.some((p) => p.id === form.poseId);

  useEffect(() => {
    if (modelGone) api.setModel("");
  }, [modelGone, api.setModel]);

  useEffect(() => {
    if (posesLoading || !form.modelId || !firstFront) return;
    if (!form.poseId || poseGone) api.setPose(firstFront.id);
  }, [posesLoading, form.modelId, form.poseId, poseGone, firstFront, api.setPose]);

  return (
    <Section title="Model & Pose">
      <div className="mb-4 max-w-xs">
        <Label htmlFor="generate-model">Model</Label>
        {modelsLoading ? (
          <p className="text-sm text-aurum-text-muted">Memuat model...</p>
        ) : models.length === 0 ? (
          <p className="text-sm text-aurum-text-muted">
            Belum ada model aktif. Tambah di Bahan Foto &gt; Model &amp; Pose.
          </p>
        ) : (
          <Select
            id="generate-model"
            value={form.modelId}
            onChange={(e) => api.setModel(e.target.value)}
          >
            <option value="">Pilih model</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        )}
      </div>

      {form.modelId &&
        (posesLoading ? (
          <p className="text-sm text-aurum-text-muted">Memuat pose...</p>
        ) : activePoses.length === 0 ? (
          <p className="text-sm text-aurum-text-muted">
            Model ini belum punya pose aktif. Tambah di Bahan Foto &gt; Model &amp; Pose.
          </p>
        ) : (
          <>
            {!hasBackPose && (
              <p className="mb-3 text-sm text-aurum-danger">
                Belum ada Pose Belakang. Tandai satu di Bahan Foto &gt; Model &amp; Pose.
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              {activePoses.map((pose) => {
                const selected = form.poseId === pose.id;
                return (
                  <button
                    key={pose.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => api.setPose(pose.id)}
                    className={cn(
                      "relative w-28 overflow-hidden rounded-[var(--radius-md)] border-2 bg-aurum-bg text-left transition-colors",
                      selected
                        ? "border-aurum-text"
                        : "border-transparent hover:border-aurum-border-strong",
                    )}
                  >
                    <img
                      src={pose.reference_image_url}
                      alt={pose.name}
                      className="aspect-[3/4] w-full object-cover"
                    />
                    <span className="block px-2 py-1.5 text-xs font-semibold text-aurum-text">
                      {pose.name}
                    </span>
                    {pose.is_back_view && (
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-aurum-dock px-2 py-0.5 text-[11px] font-bold text-white">
                        Belakang
                      </span>
                    )}
                    {selected && (
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-aurum-lime p-1 text-aurum-on-tile">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        ))}
    </Section>
  );
}
