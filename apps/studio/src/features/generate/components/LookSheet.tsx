import {
  Button,
  type ChipItem,
  GroupLabel,
  Modal,
  OneLineChips,
  PhotoGrid,
  PhotoTile,
} from "@deera/shared/components/aurum";
import { useState } from "react";
import type { useModels } from "../../models";
import type { usePoses } from "../../poses";
import type { GenerateFormApi } from "../hooks";
import { StyleSection } from "./StyleSection";

type Tab = "look" | "style";

const TABS: ChipItem<Tab>[] = [
  { value: "look", label: "Model dan pose" },
  { value: "style", label: "Gaya" },
];

export function LookSheet({
  api,
  open,
  models,
  poses,
  posesLoading,
  onClose,
}: {
  api: GenerateFormApi;
  open: boolean;
  models: ReturnType<typeof useModels>["models"];
  poses: ReturnType<typeof usePoses>["poses"];
  posesLoading: boolean;
  onClose: () => void;
}) {
  const { form } = api;
  const [tab, setTab] = useState<Tab>("look");

  return (
    <Modal
      open={open}
      size="wide"
      compact
      closeOnBack
      title="Model, pose, dan gaya"
      onClose={onClose}
      footer={
        <Button variant="highlight" className="w-full" onClick={onClose}>
          Selesai
        </Button>
      }
    >
      <OneLineChips mode="radio" label="Bagian" items={TABS} value={tab} onChange={setTab} />

      {tab === "look" && (
        <>
          <GroupLabel>Model</GroupLabel>
          {models.length === 0 ? (
            <p className="px-1 text-sm text-aurum-text-muted">
              Belum ada model aktif. Tambah di Bahan Foto, Model &amp; Pose.
            </p>
          ) : (
            <PhotoGrid>
              {models.map((m) => (
                <PhotoTile
                  key={m.id}
                  photo={m.thumbnail_url}
                  title={m.name}
                  pressed={form.modelId === m.id}
                  selected={form.modelId === m.id}
                  onOpen={() => form.modelId !== m.id && api.setModel(m.id)}
                />
              ))}
            </PhotoGrid>
          )}

          {form.modelId && (
            <>
              <GroupLabel>Pose</GroupLabel>
              {posesLoading ? (
                <p className="px-1 text-sm text-aurum-text-muted">Memuat pose...</p>
              ) : poses.length === 0 ? (
                <p className="px-1 text-sm text-aurum-text-muted">
                  Model ini belum punya pose aktif. Tambah di Bahan Foto, Model &amp; Pose.
                </p>
              ) : (
                <PhotoGrid>
                  {poses.map((p) => (
                    <PhotoTile
                      key={p.id}
                      photo={p.reference_image_url}
                      title={p.name}
                      label={p.is_back_view ? "Belakang" : undefined}
                      pressed={form.poseId === p.id}
                      selected={form.poseId === p.id}
                      onOpen={() => api.setPose(p.id)}
                    />
                  ))}
                </PhotoGrid>
              )}
            </>
          )}
        </>
      )}

      {tab === "style" && <StyleSection api={api} />}
    </Modal>
  );
}
