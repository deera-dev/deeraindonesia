import { ConfirmDialog } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useDeleteTokoMutation, type usePetaRencana } from "../hooks";
import type { Toko, TokoKunjungan } from "../schema";
import KunjunganModal from "./KunjunganModal";
import TokoDetailModal from "./TokoDetailModal";
import TokoFormModal from "./TokoFormModal";

export type NgorderModal =
  | { type: "form"; toko: Toko | null }
  | { type: "detail"; toko: Toko }
  | { type: "feedback"; row: TokoKunjungan }
  | { type: "delete"; toko: Toko }
  | null;

export default function NgorderModals({
  modal,
  setModal,
  tokoById,
  daerahOptions,
  rencana,
}: {
  modal: NgorderModal;
  setModal: (modal: NgorderModal) => void;
  tokoById: Map<string, Toko>;
  daerahOptions: string[];
  rencana: ReturnType<typeof usePetaRencana>;
}) {
  const deleteMutation = useDeleteTokoMutation();
  const close = () => setModal(null);
  useBackButtonClose(modal?.type === "delete", close);
  if (!modal) return null;

  if (modal.type === "form") {
    return (
      <TokoFormModal
        initial={modal.toko}
        daerahOptions={daerahOptions}
        onClose={close}
        onSaved={close}
      />
    );
  }

  if (modal.type === "detail") {
    const toko = tokoById.get(modal.toko.id) ?? modal.toko;
    return (
      <TokoDetailModal
        toko={toko}
        onClose={close}
        onEdit={(t) => setModal({ type: "form", toko: t })}
        onDelete={(t) => setModal({ type: "delete", toko: t })}
      />
    );
  }

  if (modal.type === "feedback") {
    const row = rencana.rows.find((r) => r.id === modal.row.id) ?? modal.row;
    const toko = tokoById.get(row.toko_id);
    if (!toko) return null;
    return (
      <KunjunganModal
        row={row}
        toko={toko}
        onSave={rencana.updateKunjungan}
        saving={rencana.isUpdating}
        onClose={close}
      />
    );
  }

  if (modal.type === "delete") {
    const toko = modal.toko;
    return (
      <ConfirmDialog
        open
        title="Hapus toko ini?"
        message={`${toko.nama} akan dihapus beserta seluruh riwayat sampel dan kunjungannya. Ini tidak bisa dibatalkan.`}
        confirmLabel="Hapus Toko"
        danger
        loading={deleteMutation.isPending}
        onConfirm={async () => {
          try {
            await deleteMutation.mutateAsync(toko.id);
            close();
          } catch (err) {
            toast.error(friendlyError("menghapus toko", err));
          }
        }}
        onCancel={close}
      />
    );
  }

  return null;
}
