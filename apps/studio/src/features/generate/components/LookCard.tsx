import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { useEffect, useState } from "react";
import { useModels } from "../../models";
import { usePoses } from "../../poses";
import { useBackgroundPresets } from "../../presets";
import { type GenerateFormApi, optionsSummary } from "../hooks";
import { LookSheet } from "./LookSheet";

export function LookCard({ api }: { api: GenerateFormApi }) {
  const { form } = api;
  const [open, setOpen] = useState(false);
  const { models, loading: modelsLoading } = useModels(true);
  const { poses, loading: posesLoading } = usePoses(form.modelId);
  const { presets } = useBackgroundPresets();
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

  const model = models.find((m) => m.id === form.modelId);
  const pose = activePoses.find((p) => p.id === form.poseId);
  const background = presets.find((p) => p.id === form.backgroundPresetId)?.name;

  return (
    <>
      <PhotoRow
        photo={pose?.reference_image_url ?? model?.thumbnail_url}
        title={
          model
            ? [model.name, pose?.name].filter(Boolean).join(", ")
            : modelsLoading
              ? "Memuat model..."
              : "Pilih model dan pose"
        }
        action={
          <Button
            size="sm"
            variant={model ? "outline" : "primary"}
            aria-label={model ? "Ubah model, pose, dan gaya" : "Pilih model dan pose"}
            onClick={() => setOpen(true)}
          >
            {model ? "Ubah" : "Pilih"}
          </Button>
        }
      >
        <RowMeta>{optionsSummary(form, background)}</RowMeta>
        {!modelsLoading && models.length === 0 && (
          <RowMeta tone="danger">
            Belum ada model aktif. Tambah di Bahan Foto, Model &amp; Pose.
          </RowMeta>
        )}
        {model && !posesLoading && !hasBackPose && (
          <RowMeta tone="danger">
            Belum ada Pose Belakang. Tandai satu di Bahan Foto, Model &amp; Pose.
          </RowMeta>
        )}
      </PhotoRow>
      <LookSheet
        api={api}
        open={open}
        models={models}
        poses={activePoses}
        posesLoading={posesLoading}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
