import { Button, ConfirmDialog, Tabs } from "@deera/shared/components/aurum";
import { useInvalidateProducts, useProducts } from "@deera/shared/features/products/hooks";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import ProduksiLayout from "../../../shared/components/ProduksiLayout";
import { useBatches } from "../../produksi-record/hooks";
import {
  useBahanOptions,
  useDeleteHppTemplate,
  useHppConfig,
  useHppConfigRows,
  useHppTemplateFilter,
  useHppTemplates,
  useSaveHppConfig,
  useSaveHppTemplates,
} from "../hooks";
import type { HppTemplate, SaveHppTemplatePayload } from "../schema";
import {
  fieldFullCls,
  filterAndSortHppTemplates,
  fmtRp,
  getBatchSiblingKodes,
  HPP_TABS,
  labelCls,
  produksiTotalPcsByKode,
} from "../utils";
import HargaDasarPanel from "./HargaDasarPanel";
import HPPCard from "./HPPCard";
import HPPFilterModal from "./HPPFilterModal";
import HPPForm from "./HPPForm";
import HPPShareModal from "./HPPShareModal";
import HppTemplateDetailSheet from "./HppTemplateDetailSheet";
import KalkulatorHPP from "./KalkulatorHPP";

export default function ProduksiHPPPage() {
  const products = useProducts().products ?? undefined;
  const invalidateProducts = useInvalidateProducts();

  const { templates, loading } = useHppTemplates();
  const { batches } = useBatches();
  const config = useHppConfig();
  const {
    rows: configRows,
    loading: configRowsLoading,
    error: configRowsError,
    refetch: refetchConfigRows,
  } = useHppConfigRows();
  const bahanOptions = useBahanOptions();

  const saveHppTemplates = useSaveHppTemplates();
  const deleteHppTemplate = useDeleteHppTemplate();
  const saveHppConfig = useSaveHppConfig();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<HppTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HppTemplate | null>(null);
  const [detailTpl, setDetailTpl] = useState<HppTemplate | null>(null);
  const [shareHPP, setShareHPP] = useState<HppTemplate | null>(null);
  const [activeTab, setActiveTab] = useState("template");
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState(false);

  useBackButtonClose(showForm, closeForm);
  useBackButtonClose(!!deleteTarget, () => !deleting && setDeleteTarget(null));

  const {
    applied: appliedFilter,
    draft: draftFilter,
    isModalOpen: isFilterModalOpen,
    openModal: openFilterModal,
    closeModal: closeFilterModal,
    setDraft: setFilterDraft,
    applyDraft: applyFilterDraft,
    resetAll: resetFilters,
    hasActiveFilter,
  } = useHppTemplateFilter();

  useSearchTarget("/produksi/hpp", ({ tab, q, create }) => {
    if (!tab) return;
    setActiveTab(tab);
    if (q) {
      resetFilters();
      setSearch(q);
    }
    if (create) openNew();
  });

  const sortedTemplates = useMemo(
    () => filterAndSortHppTemplates(templates, appliedFilter, { products, search }),
    [templates, appliedFilter, products, search],
  );

  const previewCount = useMemo(
    () =>
      isFilterModalOpen
        ? filterAndSortHppTemplates(templates, draftFilter, { products, search }).length
        : 0,
    [isFilterModalOpen, templates, draftFilter, products, search],
  );

  const editingSiblingKodes = useMemo(
    () => (editing ? getBatchSiblingKodes(batches, editing.kode_produk) : []),
    [editing, batches],
  );

  const produksiTotalByKode = useMemo(() => produksiTotalPcsByKode(batches), [batches]);

  async function handleSave(payloads: SaveHppTemplatePayload | SaveHppTemplatePayload[]) {
    const arr = Array.isArray(payloads) ? payloads : [payloads];
    await saveHppTemplates(arr);
    invalidateProducts();
    toast.success(
      arr.length > 1
        ? `${arr.length} template HPP berhasil disimpan.`
        : "Template HPP berhasil disimpan.",
    );
    setShowForm(false);
    setEditing(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteHppTemplate(deleteTarget);
      toast.success("Template HPP dihapus.");
      setDeleteTarget(null);
    } catch (e) {
      toast.error(friendlyError("menghapus template HPP", e));
    } finally {
      setDeleting(false);
    }
  }

  function openNew() {
    setEditing(null);
    setShowForm(true);
  }
  function openEdit(tpl: HppTemplate) {
    setDetailTpl(null);
    setEditing(tpl);
    setShowForm(true);
  }
  function closeForm() {
    setShowForm(false);
    setEditing(null);
  }
  function openDelete(tpl: HppTemplate) {
    setDetailTpl(null);
    setDeleteTarget(tpl);
  }
  function openShare(tpl: HppTemplate) {
    setDetailTpl(null);
    setShareHPP(tpl);
  }

  const headerAction =
    activeTab === "template" ? (
      <Button onClick={openNew}>
        <Plus size={18} aria-hidden />
        Buat HPP
      </Button>
    ) : null;

  return (
    <ProduksiLayout headerAction={headerAction}>
      <div className="-mx-4 md:-mx-8 xl:-mx-10 2xl:-mx-12 -mt-4 md:-mt-6 mb-5">
        <Tabs
          label="Bagian HPP"
          tabs={HPP_TABS.map(({ key, label }) => ({ value: key, label }))}
          value={activeTab}
          onChange={setActiveTab}
        />
      </div>

      {activeTab === "template" && (
        <>
          {!loading && templates.length > 0 && (
            <div className="mb-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={openFilterModal}
                  aria-label={hasActiveFilter ? `Filter (${sortedTemplates.length})` : "Filter"}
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
                      {sortedTemplates.length}
                    </span>
                  )}
                </button>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari kode atau nama produk..."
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
                  {sortedTemplates.length} template &middot; &ldquo;{search}&rdquo;
                </p>
              )}
            </div>
          )}

          {loading ? (
            <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
          ) : templates.length === 0 ? (
            <p className="text-sm text-aurum-text-muted text-center py-8">
              Belum ada template HPP.
            </p>
          ) : sortedTemplates.length === 0 ? (
            <p className="text-sm text-aurum-text-muted text-center py-8">
              Tidak ada template HPP yang cocok.
            </p>
          ) : (
            <div className="space-y-3 md:space-y-0 md:grid md:grid-cols-2 md:gap-3 lg:grid-cols-3 2xl:grid-cols-4">
              {sortedTemplates.map((tpl) => (
                <HPPCard
                  key={tpl.id}
                  tpl={tpl}
                  produk={products?.find((p) => p.kode === tpl.kode_produk)}
                  onEdit={openEdit}
                  onDelete={openDelete}
                  onShare={openShare}
                  onOpenDetail={setDetailTpl}
                />
              ))}
            </div>
          )}

          {isFilterModalOpen && (
            <HPPFilterModal
              draft={draftFilter}
              onChange={setFilterDraft}
              previewCount={previewCount}
              onApply={applyFilterDraft}
              onReset={resetFilters}
              onClose={closeFilterModal}
            />
          )}
        </>
      )}

      {activeTab === "harga-dasar" && (
        <div className="md:max-w-4xl">
          <HargaDasarPanel
            rows={configRows}
            loading={configRowsLoading}
            error={configRowsError}
            onSave={saveHppConfig}
            onRetry={refetchConfigRows}
          />
        </div>
      )}

      {activeTab === "kalkulator" && (
        <div className="md:max-w-4xl">
          <KalkulatorHPP
            fmtRp={fmtRp}
            fieldFullCls={fieldFullCls}
            labelCls={labelCls}
            config={config}
            templates={templates}
          />
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="absolute inset-0" onClick={closeForm} />
          <div className="relative bg-aurum-surface w-full max-w-lg h-[95dvh] flex flex-col border border-aurum-border shadow-xl">
            <div className="shrink-0 flex items-center justify-between px-4 py-4 border-b border-aurum-border">
              <h2 className="font-body text-sm text-aurum-text">
                {editing
                  ? `Edit HPP — ${editing.kode_produk}${editingSiblingKodes.length > 0 ? ` (+${editingSiblingKodes.length} produk 1 gelaran)` : ""}`
                  : "Buat Template HPP"}
              </h2>
              <button
                aria-label="Tutup"
                onClick={closeForm}
                className="text-aurum-text-muted hover:text-aurum-text transition text-lg leading-none"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <HPPForm
                key={editing?.id ?? "new"}
                initial={editing}
                products={products}
                config={config}
                bahanOptions={bahanOptions}
                siblingKodes={editingSiblingKodes}
                templates={templates}
                produksiTotalByKode={produksiTotalByKode}
                onSave={handleSave}
                onCancel={closeForm}
              />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Template HPP"
        message={`Hapus template HPP untuk ${deleteTarget?.kode_produk ?? ""}?`}
        confirmLabel="Hapus"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      {detailTpl && (
        <HppTemplateDetailSheet
          tpl={detailTpl}
          produk={products?.find((p) => p.kode === detailTpl.kode_produk)}
          onClose={() => setDetailTpl(null)}
          onEdit={openEdit}
          onDelete={openDelete}
          onShare={openShare}
        />
      )}

      {shareHPP && (
        <HPPShareModal
          tpl={shareHPP}
          produk={products?.find((p) => p.kode === shareHPP.kode_produk)}
          onClose={() => setShareHPP(null)}
        />
      )}
    </ProduksiLayout>
  );
}
