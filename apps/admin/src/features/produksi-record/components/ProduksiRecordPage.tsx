import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useSearch } from "@tanstack/react-router";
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
      <div className="relative bg-skin-card w-full max-w-lg h-[95dvh] flex flex-col border-2 border-skin-bdr shadow-xl">
        <div className="shrink-0 flex items-center justify-between px-4 py-4 border-b border-skin-bdr-lt">
          <h2 className="font-editorial text-sm tracking-[0.2em] uppercase text-skin-text2">
            {title}
          </h2>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-skin-text3 hover:text-skin-text transition text-xl leading-none"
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
      toast.error("Gagal hapus: " + (e as Error).message);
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
    <button
      onClick={() => setShowForm(true)}
      className="px-4 py-2 font-editorial text-xs tracking-[0.18em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition whitespace-nowrap"
    >
      + Produk Baru
    </button>
  );

  return (
    <ProduksiLayout title="Catatan Produksi" headerAction={headerAction}>
      <div className="">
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
                    ? "bg-skin-accent border-skin-accent text-skin-on-accent"
                    : "bg-skin-card border-skin-bdr text-skin-text3 hover:border-skin-accent hover:text-skin-accent-text"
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
                  <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-skin-card border-2 border-skin-accent text-skin-accent-text text-[10px] font-bold flex items-center justify-center">
                    {sorted.length}
                  </span>
                )}
              </button>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode, nama, bahan, no. batch, catatan..."
                className="flex-1 min-w-0 h-11 bg-skin-card border-2 border-skin-bdr px-4 text-base text-skin-text focus:outline-none focus:border-skin-accent transition font-editorial placeholder:text-skin-text4"
              />
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="flex-shrink-0 text-xs font-editorial tracking-[0.1em] uppercase text-skin-text3 hover:text-red-500 underline"
                >
                  Hapus
                </button>
              )}
            </div>
            {search.trim() && (
              <p className="mt-2 text-sm text-skin-text3 font-editorial">
                {sorted.length} batch &middot; &ldquo;{search}&rdquo;
              </p>
            )}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-skin-text3 text-center py-8">Memuat...</p>
        ) : batches.length === 0 ? (
          <p className="text-sm text-skin-text3 text-center py-8">Belum ada catatan produksi.</p>
        ) : sorted.length === 0 ? (
          <p className="text-sm text-skin-text3 text-center py-8">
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

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="absolute inset-0" onClick={() => !deleting && setDeleteTarget(null)} />
          <div className="relative bg-skin-card border-2 border-red-500/40 p-6 w-full max-w-sm space-y-4">
            <p className="font-editorial text-sm tracking-[0.15em] uppercase text-red-400">
              Hapus Batch & Produk
            </p>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-skin-text">
                {deleteTarget.kode_produk} — {deleteTarget.nama_produk}
              </p>
              <p className="text-xs text-skin-text3">Tindakan ini akan menghapus permanen:</p>
              <ul className="text-xs text-skin-text3 space-y-0.5 pl-3 list-disc">
                <li>Semua catatan batch produksi untuk produk ini</li>
                <li>Data produk, template HPP, expected stok / buku potongan</li>
                <li>Stok aktual (semua lokasi)</li>
              </ul>
              <p className="text-xs text-red-400 pt-1 font-semibold">Tidak bisa dibatalkan.</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="flex-1 py-3 font-editorial text-sm tracking-[0.2em] uppercase border-2 border-skin-bdr text-skin-text2 transition disabled:opacity-60"
              >
                Batal
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-3 font-editorial text-sm tracking-[0.2em] uppercase text-white bg-red-500 hover:bg-red-600 transition disabled:opacity-60"
              >
                {deleting ? "Menghapus..." : "Hapus Semua"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ProduksiLayout>
  );
}
