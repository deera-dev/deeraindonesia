import { Check } from "lucide-react";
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

  return (
    <Section
      title="Model & Pose"
      hint="Pose utama untuk foto tampak depan. Tampak belakang memakai Pose Belakang model."
    >
      <div className="mb-4 max-w-xs">
        <Label htmlFor="generate-model">Model</Label>
        {modelsLoading ? (
          <p className="text-sm text-aurum-text-muted">Memuat model...</p>
        ) : models.length === 0 ? (
          <p className="text-sm text-aurum-text-muted">
            Belum ada model aktif. Tambah dulu di Bahan Foto &gt; Model &amp; Pose.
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
                Model ini belum punya Pose Belakang. Tandai satu pose sebagai Pose Belakang di Bahan
                Foto &gt; Model &amp; Pose.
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
                      "relative w-28 overflow-hidden rounded-lg border text-left transition-colors",
                      selected
                        ? "border-aurum-accent ring-2 ring-aurum-accent/30"
                        : "border-aurum-border hover:border-aurum-accent/50",
                    )}
                  >
                    <img
                      src={pose.reference_image_url}
                      alt={pose.name}
                      className="aspect-[3/4] w-full object-cover"
                    />
                    <span className="block truncate px-2 py-1 text-xs text-aurum-text">
                      {pose.name}
                      {pose.is_back_view ? " (Belakang)" : ""}
                    </span>
                    {selected && (
                      <span className="absolute right-1 top-1 rounded-full bg-aurum-accent p-0.5 text-aurum-bg">
                        <Check className="h-3 w-3" />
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
