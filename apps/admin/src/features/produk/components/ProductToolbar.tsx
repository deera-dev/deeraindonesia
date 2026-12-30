import { FilterBar, OneLineChips } from "@deera/shared/components/aurum";
import { activePills, clearPill, quickChips, quickValue } from "../filterOptions";
import type { ProductList } from "../useProductList";
import type { SelectMode } from "../useSelectMode";

const link = "min-h-11 font-bold text-aurum-text underline underline-offset-4 disabled:opacity-40";

export default function ProductToolbar({
  list,
  select,
}: {
  list: ProductList;
  select: SelectMode;
}) {
  const { filter, badge, shown } = list;
  const quick = quickValue(filter.applied, badge);
  const codes = shown.map((p) => p.kode);
  const allOn = codes.length > 0 && codes.every(select.selection.has);

  return (
    <div className="lg:flex lg:items-start lg:gap-5 lg:pb-3">
      <div className="lg:flex-1 lg:min-w-0">
        <FilterBar
          search={list.search}
          onSearch={list.setSearch}
          placeholder="Cari kode atau bahan"
          words={list.words}
          onOpenFilter={filter.openModal}
          activeFilters={activePills(filter.applied, badge)}
          onRemoveFilter={(key) =>
            key === "badge" ? list.setBadge(null) : filter.patchApplied(clearPill(key))
          }
          onClearFilters={list.clear}
        >
          {/* Asks for a line of chips; without it a long list always drops below the search field. */}
          <div className="lg:w-[600px] lg:min-w-full lg:max-w-full">
            <OneLineChips
              mode="pressed"
              label="Tampilkan"
              value={quick}
              onChange={(v) => list.setQuick(v === quick ? null : v)}
              items={quickChips(list.badges)}
            />
          </div>
        </FilterBar>
      </div>
      <div className="flex items-center justify-between gap-4 font-body text-sm font-semibold text-aurum-text-muted lg:shrink-0 lg:min-h-12">
        <span className="flex-1 min-w-0 tabular-nums lg:whitespace-nowrap">
          {shown.length} produk
        </span>
        {select.on ? (
          <>
            <button
              type="button"
              className={link}
              disabled={select.busy || codes.length === 0}
              onClick={() => select.selection.toggleAll(codes)}
            >
              {allOn ? "Batal pilih semua" : "Pilih semua"}
            </button>
            <button type="button" className={link} disabled={select.busy} onClick={select.stop}>
              Selesai
            </button>
          </>
        ) : (
          <button type="button" className={link} onClick={select.start}>
            Pilih
          </button>
        )}
      </div>
    </div>
  );
}
