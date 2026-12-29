import { Modal, PhotoTile } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { ActionSheet } from "../../../shared/components/ActionSheet";
import { SheetPhoto } from "../../../shared/components/SheetPhoto";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { useDeletePose, useSetBackView, useUpdatePose } from "../hooks";
import { type AiPose, SOURCE_OPTIONS } from "../schema";
import { PoseForm } from "./PoseForm";

export function PoseCard({ pose }: { pose: AiPose }) {
  const updatePose = useUpdatePose();
  const deletePose = useDeletePose();
  const setBackView = useSetBackView();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const source = SOURCE_OPTIONS.find((o) => o.value === pose.source)?.label;

  async function toggleActive() {
    try {
      await updatePose({ id: pose.id, patch: { is_active: !pose.is_active } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah status");
    }
  }

  async function toggleBackView() {
    const nextValue = !pose.is_back_view;
    try {
      await setBackView({ id: pose.id, model_id: pose.model_id, value: nextValue });
      toast.success(
        nextValue
          ? `"${pose.name}" ditandai sebagai Pose Belakang`
          : `Tanda Pose Belakang dilepas dari "${pose.name}"`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menandai pose");
    }
  }

  async function handleDelete() {
    const ok = await confirmDialog({
      title: `Hapus pose "${pose.name}"?`,
      confirmLabel: "Hapus",
      danger: true,
    });
    if (!ok) return;
    try {
      await deletePose(pose.id);
      toast.success("Pose dihapus");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus pose");
    }
  }

  return (
    <>
      <PhotoTile
        photo={pose.reference_image_url}
        title={<span className="text-sm">{pose.name}</span>}
        label={!pose.is_active ? "Nonaktif" : pose.is_back_view ? "Belakang" : undefined}
        dimmed={!pose.is_active}
        openLabel={`Aksi ${pose.name}`}
        onOpen={() => setOpen(true)}
      />
      <ActionSheet
        open={open}
        title={pose.name}
        subtitle={[
          source,
          pose.is_active ? "Aktif" : "Nonaktif",
          pose.is_back_view ? "Pose Belakang" : null,
        ]
          .filter(Boolean)
          .join(", ")}
        items={[
          { label: pose.is_active ? "Nonaktifkan" : "Aktifkan", onSelect: toggleActive },
          {
            label: pose.is_back_view ? "Batal Tandai Belakang" : "Tandai Belakang",
            onSelect: toggleBackView,
          },
          { label: "Ubah", onSelect: () => setEditing(true) },
          { label: "Hapus", onSelect: handleDelete, danger: true },
        ]}
        onClose={() => setOpen(false)}
      >
        <SheetPhoto url={pose.reference_image_url} alt={pose.name} text={pose.description} />
      </ActionSheet>
      <Modal
        open={editing}
        compact
        closeOnBack
        title={`Ubah ${pose.name}`}
        onClose={() => setEditing(false)}
      >
        <PoseForm modelId={pose.model_id} pose={pose} onDone={() => setEditing(false)} />
      </Modal>
    </>
  );
}
