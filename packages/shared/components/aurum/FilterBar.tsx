import type { ReactNode } from "react";
import { useFieldPicks } from "../../hooks/useFieldPicks";
import { matchWords } from "../../lib/suggest";

export interface ActiveFilter {
  key: string;
  label: string;
}

export interface FilterBarProps {
  search: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  /** Words worth searching here, best first. The text keyboard offers the ones that fit. */
  words?: (string | null | undefined)[];
  onOpenFilter?: () => void;
  activeFilters?: ActiveFilter[];
  onRemoveFilter?: (key: string) => void;
  onClearFilters?: () => void;
  /** Chips under the search field for the filters used every day. */
  children?: ReactNode;
}

export function FilterBar({
  search,
  onSearch,
  placeholder = "Cari…",
  words = [],
  onOpenFilter,
  activeFilters = [],
  onRemoveFilter,
  onClearFilters,
  children,
}: FilterBarProps) {
  const searchRef = useFieldPicks(matchWords(words, search));
  return (
    <div className="space-y-2 lg:space-y-0 lg:flex lg:flex-wrap lg:items-center lg:gap-3">
      <div className="flex gap-2 lg:flex-1 lg:min-w-[260px] lg:max-w-md">
        <input
          ref={searchRef}
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="flex-1 min-w-0 h-12 px-5 rounded-full border border-transparent bg-aurum-surface font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent"
        />
        {onOpenFilter && (
          <button
            type="button"
            onClick={onOpenFilter}
            className="h-12 px-5 shrink-0 rounded-full border border-transparent bg-aurum-surface font-body text-sm font-bold text-aurum-text hover:border-aurum-accent"
          >
            Filter
            {activeFilters.length > 0 && (
              <span className="ml-1.5 tabular-nums text-aurum-accent">{activeFilters.length}</span>
            )}
          </button>
        )}
      </div>
      {children && <div className="space-y-2 empty:hidden lg:flex-auto lg:min-w-0">{children}</div>}
      {activeFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeFilters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => onRemoveFilter?.(f.key)}
              aria-label={`Hapus filter ${f.label}`}
              className="min-h-8 px-3 rounded-full bg-aurum-accent-soft text-aurum-accent font-body text-xs font-semibold"
            >
              {f.label} ×
            </button>
          ))}
          {onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="min-h-8 px-2 font-body text-xs font-semibold text-aurum-text-muted underline hover:text-aurum-text"
            >
              Hapus filter
            </button>
          )}
        </div>
      )}
    </div>
  );
}
