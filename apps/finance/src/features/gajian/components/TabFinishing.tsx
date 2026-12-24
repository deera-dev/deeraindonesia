import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useDeleteFinishing, useFinishing } from "../hooks";
import type { FinishingItem } from "../schema";
import FinishingForm from "./FinishingForm";
import FinishingStockModal from "./FinishingStockModal";
import TabHeader from "./TabHeader";

export default function TabFinishing({
  gajianId,
  karyawanList,
}: {
  gajianId: string;
  karyawanList: Karyawan[];
}) {
  const { record, loading } = useFinishing(gajianId);
  const deleteFinishing = useDeleteFinishing();
  const [showForm, setShowForm] = useState(false);
  const [reconcile, setReconcile] = useState<{
    items: FinishingItem[];
    gajianFinishingId: string | null;
  } | null>(null);
  const isCreate = !record;

  const askConfirm = useConfirm();

  async function handleDelete() {
    if (
      !(await askConfirm({
        title: "Hapus data finishing ini?",
        message: "Data yang dihapus tidak bisa dikembalikan.",
        confirmLabel: "Ya, Hapus",
        danger: true,
      }))
    )
      return;
    try {
      await deleteFinishing(record!.id);
      toast.success("Data finishing dihapus.");
    } catch (err) {
      toast.error(errorText("Data finishing belum terhapus.", err));
    }
  }

  if (loading) return <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>;

  return (
    <div>
      <TabHeader title="Finishing" />
      <p className="font-body text-[11px] text-aurum-text-muted/70 mb-3">1 entri per periode</p>

      {!record ? (
        <div className="text-center py-8">
          <p className="text-sm text-aurum-text-muted mb-3">Belum ada data finishing.</p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="font-body text-xs tracking-[0.12em] uppercase text-aurum-accent hover:text-aurum-accent transition"
          >
            + Input Finishing
          </button>
        </div>
      ) : (
        <div className="bg-aurum-surface-raised p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-body text-sm text-aurum-text">
              {karyawanList.find((k) => k.id === record.karyawan_id)?.nama ?? "— Belum dipilih —"}
            </span>
            <span className="font-body tabular-nums text-sm font-semibold text-aurum-text">
              {fmtRp(record.total_upah)}
            </span>
          </div>
          <p className="font-body text-xs text-aurum-text-muted/70">
            {(record.items ?? []).length} produk
          </p>
          <div className="space-y-1 border-t border-aurum-border pt-2">
            {(record.items ?? []).map((it, i) => (
              <p key={i} className="font-body text-xs text-aurum-text-muted">
                {it.nama_produk || `Produk ${i + 1}`} — {it.jumlah} pcs finishing
                {it.kancing_qty ? ` + ${it.kancing_qty} kancing` : ""}
                {it.pakai_lubang && it.lubang_qty ? ` + ${it.lubang_qty} lubang` : ""}
              </p>
            ))}
          </div>
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="text-xs font-body text-aurum-accent hover:text-aurum-accent transition"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                const relevantItems = (record.items ?? []).filter((it) => Number(it.jumlah) > 0);
                if (relevantItems.length > 0)
                  setReconcile({ items: relevantItems, gajianFinishingId: record.id });
              }}
              className="text-xs font-body text-aurum-accent hover:text-aurum-accent transition"
            >
              Rekonsiliasi Stok
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="text-xs font-body text-aurum-danger"
            >
              Hapus
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <FinishingForm
          gajianId={gajianId}
          initial={record}
          karyawanList={karyawanList}
          onClose={() => setShowForm(false)}
          onSave={({ items, gajianFinishingId }) => {
            setShowForm(false);
            if (!isCreate) return;
            const relevantItems = (items ?? []).filter((it) => Number(it.jumlah) > 0);
            if (relevantItems.length > 0) setReconcile({ items: relevantItems, gajianFinishingId });
          }}
        />
      )}

      {reconcile && (
        <FinishingStockModal
          items={reconcile.items}
          gajianFinishingId={reconcile.gajianFinishingId}
          onClose={() => setReconcile(null)}
        />
      )}
    </div>
  );
}
