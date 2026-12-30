import { Modal, PhotoTile } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { type ReactNode, useState } from "react";
import { ActionSheet } from "../../../shared/components/ActionSheet";
import { SheetPhoto } from "../../../shared/components/SheetPhoto";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";

/** One background or accessory: a photo, with everything else behind a tap. */
export function PresetTile({
  preset,
  meta,
  details,
  form,
  onToggleActive,
  onDelete,
}: {
  preset: {
    name: string;
    prompt_fragment: string;
    reference_image_url: string | null;
    is_active: boolean;
  };
  meta?: string;
  details?: string;
  form: (close: () => void) => ReactNode;
  onToggleActive: () => Promise<unknown>;
  onDelete: () => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  const wide = useWideScreen(TABLE_WIDTH);
  const [editing, setEditing] = useState(false);
  const { name, is_active: active } = preset;

  async function toggleActive() {
    try {
      await onToggleActive();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah status");
    }
  }

  async function handleDelete() {
    const ok = await confirmDialog({
      title: `Hapus ${name}?`,
      confirmLabel: "Hapus",
      danger: true,
    });
    if (!ok) return;
    try {
      await onDelete();
      toast.success("Gaya dihapus");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus gaya");
    }
  }

  return (
    <>
      <PhotoTile
        photo={preset.reference_image_url}
        title={name}
        meta={meta}
        label={active ? undefined : "Nonaktif"}
        dimmed={!active}
        openLabel={`Aksi ${name}`}
        onOpen={() => setOpen(true)}
      />
      <ActionSheet
        open={open}
        title={name}
        subtitle={[active ? "Aktif" : "Nonaktif", meta, details].filter(Boolean).join(", ")}
        items={[
          { label: active ? "Nonaktifkan" : "Aktifkan", onSelect: toggleActive },
          { label: "Ubah", onSelect: () => setEditing(true) },
          { label: "Hapus", onSelect: handleDelete, danger: true },
        ]}
        onClose={() => setOpen(false)}
      >
        <SheetPhoto url={preset.reference_image_url} alt={name} text={preset.prompt_fragment} />
      </ActionSheet>
      <Modal
        open={editing}
        size={wide ? "wide" : "default"}
        compact
        closeOnBack
        title={`Ubah ${name}`}
        onClose={() => setEditing(false)}
      >
        {form(() => setEditing(false))}
      </Modal>
    </>
  );
}
