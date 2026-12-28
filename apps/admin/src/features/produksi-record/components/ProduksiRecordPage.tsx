import { Button, ConfirmDialog } from "@deera/shared/components/aurum";
import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useSearch } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import ProduksiLayout from "../../../shared/components/ProduksiLayout";
import { useInvalidateStokBahan } from "../../produksi-bahan/hooks";
import { useBatches, useBatchFilter, useDeleteBatch, useResyncBahanDipakai } from "../hooks";
import type { ProduksiBatch } from "../schema";
import { filterAndSortBatches } from "../utils";
import BatchCard from "./BatchCard";
import BatchFilterModal from "./BatchFilterModal";
import BatchForm from "./BatchForm";

function BatchModal({
  title,
  batch,
  onClose,
  onSave,
}: {
  title: string;
  batch?: ProduksiBatch | null;
  onClose: () => void;
  onSave: () => unknown;
}) {
  useBackButtonClose(true, onClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[95dvh] flex flex-col border border-aurum-border shadow-xl">
        <div className="shrink-0 flex items-center justify-between px-4 py-4 border-b border-aurum-border">
          <h2 className="font-body text-sm text-aurum-text">{title}</h2>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text transition text-xl leading-none"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-hidden">
          <BatchForm initial={batch} onSave={onSave} onCancel={onClose} />
        </div>
      </div>
    </div>
  );
}

export default function ProduksiRecordPage() {
  const invalidateProducts = useInvalidateProducts();
  const invalidateStokBahan = useInvalidateStokBahan();
  const { batches, loading } = useBatches();
  const deleteBatch = useDeleteBatch();
  const resyncBahanDipakai = useResyncBahanDipakai();
  const routeSearch: { baru?: unknown } = useSearch({ strict: false });
  const [showForm, setShowForm] = useState(() => String(routeSearch.baru ?? "") === "1");
  const [editTarget, setEditTarget] = useState<ProduksiBatch | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProduksiBatch | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");

  useBackButtonClose(!!deleteTarget, () => !deleting && setDeleteTarget(null));

  const {
    applied: appliedFilter,
    draft: draftFilter,
    isModalOpen,
    openModal,
    closeModal,
    setDraft,
    applyDraft,
    resetAll: resetFilters,
    hasActiveFilter,
  } = useBatchFilter();

  useSearchTarget("/produksi/batch", ({ q, open, create }) => {
    if (create) setShowForm(true);
    if (!q) return;
    resetFilters();
    setSearch(q);
    if (open) highlightRecord(open);
  });

  const sorted = useMemo(
    () => filterAndSortBatches(batches, appliedFilter, { search }),
    [batches, appliedFilter, search],
  );

  const previewCount = useMemo(
    () => (isModalOpen ? filterAndSortBatches(batches, draftFilter, { search }).length : 0),
    [isModalOpen, batches, draftFilter, search],
  );

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBatch(deleteTarget);
      invalidateProducts();
      invalidateStokBahan();
      toast.success(`${deleteTarget.nama_produk ?? deleteTarget.kode_produk} berhasil dihapus.`);
      setDeleteTarget(null);
    } catch (e) {
      toast.error(friendlyError("menghapus batch & produk", e));
    } finally {
      setDeleting(false);
    }
  }

  async function handleSync(batch: ProduksiBatch) {
    await resyncBahanDipakai(batch);
    invalidateStokBahan();
    toast.success(`Pemakaian bahan batch ${batch.batch_no} berhasil disinkronkan.`);
  }

  const headerAction = (
    <Button onClick={() => setShowForm(true)}>
      <Plus size={18} aria-hidden />
      Produk Baru
    </Button>
  );

  return (
    <ProduksiLayout headerAction={headerAction}>
      <div>
        {!loading && batches.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openModal}
                aria-label={hasActiveFilter ? `Filter (${sorted.length})` : "Filter"}
                title="Filter"
                className={`relative flex-shrink-0 w-11 h-11 flex items-center justify-center border-2 transition ${
                  hasActiveFilter
                    ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                    : "bg-aurum-surface border-aurum-border text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 5h18l-7 8v5l-4 2v-7L3 5z" />
                </svg>
                {hasActiveFilter && (
                  <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-aurum-surface border-2 border-aurum-accent text-aurum-accent text-[10px] font-bold flex items-center justify-center">
                    {sorted.length}
                  </span>
                )}
              </button>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode, nama, bahan, no. batch, catatan..."
                className="flex-1 min-w-0 h-11 bg-aurum-surface border border-aurum-border px-4 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition font-body placeholder:text-aurum-text-muted/70"
              />
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="flex-shrink-0 text-xs font-body text-aurum-text-muted hover:text-aurum-danger underline"
                >
                  Hapus
                </button>
              )}
            </div>
            {search.trim() && (
              <p className="mt-2 text-sm text-aurum-text-muted font-body">
                {sorted.length} batch &middot; &ldquo;{search}&rdquo;
              </p>
            )}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
        ) : batches.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-8">
            Belum ada catatan produksi.
          </p>
        ) : sorted.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-8">
            Tidak ada catatan produksi yang cocok.
          </p>
        ) : (
          <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 2xl:grid-cols-3 lg:gap-3 lg:items-stretch">
            {sorted.map((b) => (
              <div key={b.id} className="lg:h-full [&>*]:lg:h-full">
                <BatchCard
                  batch={b}
                  onEdit={setEditTarget}
                  onDelete={setDeleteTarget}
                  onSync={handleSync}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <BatchFilterModal
          draft={draftFilter}
          onChange={setDraft}
          previewCount={previewCount}
          onApply={applyDraft}
          onReset={resetFilters}
          onClose={closeModal}
        />
      )}

      {showForm && (
        <BatchModal
          title="Produk Baru & Batch"
          onClose={() => setShowForm(false)}
          onSave={async () => {
            invalidateStokBahan();
            setShowForm(false);
          }}
        />
      )}

      {editTarget && (
        <BatchModal
          title={`Edit Batch — ${editTarget.kode_produk}`}
          batch={editTarget}
          onClose={() => setEditTarget(null)}
          onSave={async () => {
            invalidateStokBahan();
            toast.success(
              `Batch ${editTarget.batch_no ?? editTarget.kode_produk ?? ""} berhasil diperbarui.`,
            );
            setEditTarget(null);
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Batch & Produk"
        message={`${deleteTarget?.kode_produk ?? ""} — ${deleteTarget?.nama_produk ?? ""}: semua batch produksi, data produk, template HPP, target produksi (buku potongan), dan stok di semua lokasi akan dihapus permanen. Tidak bisa dibatalkan.`}
        confirmLabel="Hapus Semua"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </ProduksiLayout>
  );
}
