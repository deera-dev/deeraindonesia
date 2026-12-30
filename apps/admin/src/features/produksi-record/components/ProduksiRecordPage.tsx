import {
  Button,
  ChipSelect,
  ConfirmDialog,
  EmptyState,
  FilterBar,
  RowList,
} from "@deera/shared/components/aurum";
import { useInvalidateProducts, useProducts } from "@deera/shared/features/products/hooks";
import {
  highlightRecord,
  useSearchDialog,
  useSearchTarget,
} from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import ProduksiLayout from "../../../shared/components/ProduksiLayout";
import { useInvalidateStokBahan } from "../../produksi-bahan/hooks";
import { hasHpp as isHppFilled, useHppTemplates } from "../../produksi-hpp";
import { useBatches, useBatchFilter, useDeleteBatch, useResyncBahanDipakai } from "../hooks";
import type { ProduksiBatch } from "../schema";
import { activeBatchFilters, filterAndSortBatches, isBahanUnsynced, newestWage } from "../utils";
import BatchCard from "./BatchCard";
import BatchDetailScreen from "./BatchDetailScreen";
import BatchFilterModal from "./BatchFilterModal";
import BatchSummary from "./BatchSummary";
import BatchTable from "./BatchTable";
import NewBatchScreen from "./NewBatchScreen";

type Quick = "semua" | "hpp" | "bahan";
const HPP_PAGE = "/produksi/hpp";

export default function ProduksiRecordPage() {
  const invalidateProducts = useInvalidateProducts();
  const invalidateStokBahan = useInvalidateStokBahan();
  const navigate = useNavigate();
  const { setTarget } = useSearchDialog();
  const { batches, loading } = useBatches();
  const { templates, loading: loadingTemplates } = useHppTemplates();
  const { products } = useProducts();
  const deleteBatch = useDeleteBatch();
  const resyncBahanDipakai = useResyncBahanDipakai();
  const routeSearch: { baru?: unknown } = useSearch({ strict: false });
  const [isNew, setIsNew] = useState(() => String(routeSearch.baru ?? "") === "1");
  const isTable = useWideScreen(TABLE_WIDTH);
  const canDock = useWideScreen();
  const [current, setCurrent] = useState<ProduksiBatch | null>(null);
  const [shownId, setShownId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProduksiBatch | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [quick, setQuick] = useState<Quick>("semua");
  const filter = useBatchFilter();

  useSearchTarget("/produksi/batch", ({ q, open, create }) => {
    if (create) setIsNew(true);
    if (!q) return;
    filter.resetAll();
    setQuick("semua");
    setSearch(q);
    if (open) highlightRecord(open);
  });

  const photos = useMemo(
    () => new Map((products ?? []).map((p) => [p.kode, p.image ?? null])),
    [products],
  );
  const withHpp = useMemo(
    () => new Set(templates.filter(isHppFilled).map((t) => t.kode_produk)),
    [templates],
  );
  const hasHpp = (b: ProduksiBatch) => loadingTemplates || withHpp.has(b.kode_produk);

  const found = useMemo(
    () => filterAndSortBatches(batches, filter.applied, { search }),
    [batches, filter.applied, search],
  );
  const previewCount = filter.isModalOpen
    ? filterAndSortBatches(batches, filter.draft, { search }).length
    : 0;
  const noHpp = found.filter((b) => !hasHpp(b));
  const unsynced = found.filter(isBahanUnsynced);
  const shown = quick === "hpp" ? noHpp : quick === "bahan" ? unsynced : found;
  const active = activeBatchFilters(filter.applied);
  const summary = canDock ? (batches.find((b) => b.id === shownId) ?? null) : null;

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBatch(deleteTarget);
      invalidateProducts();
      invalidateStokBahan();
      toast.success(`${deleteTarget.kode_produk} kehapus.`);
      setDeleteTarget(null);
      setCurrent(null);
    } catch (e) {
      toast.error(friendlyError("menghapus batch & produk", e));
    } finally {
      setDeleting(false);
    }
  }

  async function handleSync(batch: ProduksiBatch) {
    setSyncingId(batch.id);
    try {
      const bahan_dipakai = await resyncBahanDipakai(batch);
      invalidateStokBahan();
      if (bahan_dipakai?.length && isBahanUnsynced({ bahan_dipakai })) {
        toast.warn(`Pemakaian bahan di HPP ${batch.kode_produk} masih 0. Isi dulu di HPP.`);
        return;
      }
      toast.success(`Pemakaian bahan ${batch.kode_produk} udah dihitung.`);
    } catch (e) {
      toast.error(friendlyError("menghitung pemakaian bahan", e));
    } finally {
      setSyncingId(null);
    }
  }

  function fillHpp(batch: ProduksiBatch) {
    setTarget({ page: HPP_PAGE, tab: "belum", open: batch.kode_produk });
    void navigate({ to: HPP_PAGE });
  }

  return (
    <ProduksiLayout
      headerAction={
        <Button size="sm" onClick={() => setIsNew(true)}>
          + Potong
        </Button>
      }
    >
      <div className="space-y-3">
        {batches.length > 0 && (
          <FilterBar
            search={search}
            onSearch={setSearch}
            placeholder="Cari kode, bahan, nomor batch"
            words={batches.map((b) => b.kode_produk)}
            onOpenFilter={filter.openModal}
            activeFilters={active}
            onRemoveFilter={(key) =>
              filter.patchApplied(active.find((f) => f.key === key)?.clear ?? {})
            }
            onClearFilters={filter.resetAll}
          >
            <ChipSelect<Quick>
              label="Tampilkan"
              value={quick}
              onChange={setQuick}
              items={[
                { value: "semua", label: "Semua" },
                { value: "hpp", label: "Tanpa HPP", count: noHpp.length },
                { value: "bahan", label: "Tanpa bahan", count: unsynced.length },
              ]}
            />
          </FilterBar>
        )}

        {loading ? (
          <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>
        ) : batches.length === 0 ? (
          <EmptyState
            message="Belum ada yang dipotong."
            action={{ label: "+ Potong", onClick: () => setIsNew(true) }}
          />
        ) : shown.length === 0 ? (
          <EmptyState message="Nggak ada batch yang cocok." />
        ) : isTable ? (
          <BatchTable
            batches={shown}
            photos={photos}
            hasHpp={hasHpp}
            syncingId={syncingId}
            selectedId={summary?.id}
            onOpen={canDock ? (b) => setShownId(b.id) : setCurrent}
            onEdit={canDock && !summary ? setCurrent : undefined}
            onFillHpp={fillHpp}
            onSync={(batch) => void handleSync(batch)}
          />
        ) : (
          <RowList>
            {shown.map((b) => (
              <BatchCard
                key={b.id}
                batch={b}
                photo={photos.get(b.kode_produk)}
                hasHpp={hasHpp(b)}
                syncing={syncingId === b.id}
                onOpen={setCurrent}
                onFillHpp={fillHpp}
                onSync={(batch) => void handleSync(batch)}
              />
            ))}
          </RowList>
        )}
      </div>

      {filter.isModalOpen && (
        <BatchFilterModal
          draft={filter.draft}
          onChange={filter.setDraft}
          previewCount={previewCount}
          onApply={filter.applyDraft}
          onReset={filter.resetAll}
          onClose={filter.closeModal}
        />
      )}

      {isNew && (
        <NewBatchScreen
          lastWage={newestWage(batches)}
          onClose={() => setIsNew(false)}
          onSaved={() => {
            invalidateStokBahan();
            setIsNew(false);
          }}
        />
      )}

      {summary && (
        <BatchSummary
          batch={summary}
          photo={photos.get(summary.kode_produk)}
          onEdit={() => setCurrent(summary)}
          // Escape inside the form above must not close this column.
          onClose={() => !current && setShownId(null)}
        />
      )}
      {current && (
        <BatchDetailScreen
          key={current.id}
          batch={current}
          onClose={() => setCurrent(null)}
          onDelete={setDeleteTarget}
          onSaved={() => {
            invalidateStokBahan();
            setCurrent(null);
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus batch dan produk?"
        message={`${deleteTarget?.kode_produk ?? ""}: semua batch produksi, data produk, HPP, target produksi di Buku Potongan, dan stok di semua lokasi ikut kehapus. Nggak bisa dibalikin.`}
        confirmLabel="Hapus semua"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </ProduksiLayout>
  );
}
