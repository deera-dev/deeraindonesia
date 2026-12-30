import { Button, Modal, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { MoreMenu } from "../../../shared/components/MoreMenu";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { useDeleteModel, useUpdateModel } from "../hooks";
import type { AiModel } from "../schema";
import { ModelForm } from "./ModelForm";

export function ModelCard({ model }: { model: AiModel }) {
  const updateModel = useUpdateModel();
  const deleteModel = useDeleteModel();
  const [editing, setEditing] = useState(false);

  async function toggleActive() {
    try {
      await updateModel({ id: model.id, patch: { is_active: !model.is_active } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah status");
    }
  }

  async function handleDelete() {
    const ok = await confirmDialog({
      title: `Hapus model "${model.name}"?`,
      description:
        "Pose yang terikat ke model ini ikut terhapus. Tindakan ini tidak bisa dibatalkan.",
      confirmLabel: "Hapus",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteModel(model.id);
      toast.success("Model dihapus");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus model");
    }
  }

  return (
    <>
      <PhotoRow
        photo={model.thumbnail_url}
        title={model.name}
        action={
          <>
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              Ubah
            </Button>
            <MoreMenu
              label={`Aksi ${model.name}`}
              title={model.name}
              items={[
                { label: model.is_active ? "Nonaktifkan" : "Aktifkan", onSelect: toggleActive },
                { label: "Hapus", onSelect: handleDelete, danger: true },
              ]}
            />
          </>
        }
      >
        <RowMeta tone={model.is_active ? "success" : "muted"}>
          {model.is_active ? "Aktif" : "Nonaktif"}
        </RowMeta>
      </PhotoRow>
      <Modal
        open={editing}
        compact
        closeOnBack
        title={`Ubah ${model.name}`}
        onClose={() => setEditing(false)}
      >
        <ModelForm model={model} onDone={() => setEditing(false)} />
      </Modal>
    </>
  );
}
