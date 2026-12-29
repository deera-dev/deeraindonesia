import {
  Button,
  ConfirmDialog,
  EmptyState,
  GroupLabel,
  Modal,
} from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useCmtKasbon, useDeleteCmtKasbon } from "../hooks";
import type { CmtKasbonRow } from "../schema";
import { calcKasbonOutstandingByVendor, fmtRp, fmtTanggal } from "../utils";

/** Advances the vendors still owe, per vendor. */
export default function KasbonVendorModal({ onClose }: { onClose: () => void }) {
  const { rows } = useCmtKasbon();
  const deleteKasbon = useDeleteCmtKasbon();
  const [target, setTarget] = useState<CmtKasbonRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const perVendor = Object.entries(calcKasbonOutstandingByVendor(rows)).filter(([, n]) => n > 0);

  async function handleDelete() {
    if (!target) return;
    setDeleting(true);
    try {
      await deleteKasbon(target.id);
      toast.success("Kasbon dihapus.");
      setTarget(null);
    } catch (err) {
      toast.error(friendlyError("menghapus kasbon vendor", err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Modal
        open
        compact
        closeOnBack
        title="Kasbon vendor"
        subtitle="Nambah kasbon lewat menu di kirimannya"
        onClose={onClose}
      >
        {perVendor.length === 0 && <EmptyState message="Nggak ada kasbon yang belum lunas." />}
        {perVendor.map(([vendor, sisa]) => (
          <section key={vendor} aria-label={vendor}>
            <GroupLabel aside={fmtRp(sisa)}>{vendor}</GroupLabel>
            {rows
              .filter((r) => r.nama_vendor === vendor && r.status === "belum")
              .map((k) => (
                <div key={k.id} className="flex items-center gap-2 px-1 font-body">
                  <span className="flex-1 min-w-0 text-[15px] font-semibold">
                    {fmtRp(k.sisa)}
                    <span className="block text-sm text-aurum-text-muted">
                      {[fmtTanggal(k.tanggal), k.keterangan].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => setTarget(k)}>
                    Hapus
                  </Button>
                </div>
              ))}
          </section>
        ))}
      </Modal>
      <ConfirmDialog
        open={target !== null}
        title="Hapus kasbon?"
        message={
          target
            ? `Kasbon ${target.nama_vendor}, sisa ${fmtRp(target.sisa)}, hilang dari catatan.`
            : ""
        }
        confirmLabel="Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setTarget(null)}
      />
    </>
  );
}
