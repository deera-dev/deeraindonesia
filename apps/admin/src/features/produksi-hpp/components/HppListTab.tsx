import {
  EmptyState,
  FilterBar,
  OverflowMenu,
  PhotoRow,
  RowList,
  RowMeta,
} from "@deera/shared/components/aurum";
import { useMemo, useState } from "react";
import { useHppTemplateFilter, useHppTemplates } from "../hooks";
import type { HppTemplate } from "../schema";
import {
  activeHppFilters,
  filterAndSortHppTemplates,
  fmtRp,
  hasHpp,
  type ProductLike,
} from "../utils";
import HPPFilterModal from "./HPPFilterModal";

const PAGE = 40;

export default function HppListTab({
  products,
  photos,
  initialSearch,
  onOpen,
  onEdit,
  onShare,
  onDelete,
}: {
  products: ProductLike[];
  photos: Map<string, string | null>;
  initialSearch: string;
  onOpen: (tpl: HppTemplate) => void;
  onEdit: (tpl: HppTemplate) => void;
  onShare: (tpl: HppTemplate) => void;
  onDelete: (tpl: HppTemplate) => void;
}) {
  const { templates, loading } = useHppTemplates();
  const filter = useHppTemplateFilter();
  const [search, setSearch] = useState(initialSearch);
  const [limit, setLimit] = useState(PAGE);
  const shown = useMemo(
    () => filterAndSortHppTemplates(templates, filter.applied, { products, search }),
    [templates, filter.applied, products, search],
  );
  const previewCount = filter.isModalOpen
    ? filterAndSortHppTemplates(templates, filter.draft, { products, search }).length
    : 0;
  const active = activeHppFilters(filter.applied);

  if (loading) {
    return <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>;
  }
  if (templates.length === 0) return <EmptyState message="Belum ada HPP." />;
  return (
    <div className="space-y-3">
      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Cari kode atau bahan"
        words={templates.map((t) => t.kode_produk)}
        onOpenFilter={filter.openModal}
        activeFilters={active}
        onRemoveFilter={(key) =>
          filter.patchApplied(active.find((f) => f.key === key)?.clear ?? {})
        }
        onClearFilters={filter.resetAll}
      />
      {shown.length === 0 && <EmptyState message="Nggak ada HPP yang cocok." />}
      <RowList>
        {shown.slice(0, limit).map((tpl) => {
          const bahan = (tpl.bahan_items ?? []).map((b) => b.nama_bahan).join(", ");
          return (
            <PhotoRow
              key={tpl.id}
              photo={photos.get(tpl.kode_produk)}
              title={tpl.kode_produk}
              onOpen={() => onOpen(tpl)}
              openLabel={`Lihat HPP ${tpl.kode_produk}`}
              action={
                <OverflowMenu
                  label={`Aksi lain untuk ${tpl.kode_produk}`}
                  items={[
                    { key: "ubah", label: "Ubah", onClick: () => onEdit(tpl) },
                    { key: "bagikan", label: "Bagikan", onClick: () => onShare(tpl) },
                    {
                      key: "hapus",
                      label: "Hapus",
                      destructive: true,
                      onClick: () => onDelete(tpl),
                    },
                  ]}
                />
              }
            >
              {hasHpp(tpl) ? (
                <RowMeta tone="strong">{fmtRp(tpl.total_hpp)}</RowMeta>
              ) : (
                <RowMeta tone="warning">Belum diisi</RowMeta>
              )}
              {bahan && <RowMeta truncate>{bahan}</RowMeta>}
              <span className="font-body text-sm font-bold text-aurum-accent underline underline-offset-2">
                Rincian
              </span>
            </PhotoRow>
          );
        })}
      </RowList>
      {shown.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE)}
          className="w-full min-h-11 font-body text-sm font-bold text-aurum-accent underline underline-offset-2"
        >
          Tampilkan lagi, sisa {shown.length - limit}
        </button>
      )}
      {filter.isModalOpen && (
        <HPPFilterModal
          draft={filter.draft}
          onChange={filter.setDraft}
          previewCount={previewCount}
          onApply={filter.applyDraft}
          onReset={filter.resetAll}
          onClose={filter.closeModal}
        />
      )}
    </div>
  );
}
