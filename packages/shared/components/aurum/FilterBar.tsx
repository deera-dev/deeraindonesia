export interface ActiveFilter {
  key: string;
  label: string;
}

export interface FilterBarProps {
  search: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  onOpenFilter?: () => void;
  activeFilters?: ActiveFilter[];
  onRemoveFilter?: (key: string) => void;
  onClearFilters?: () => void;
}

export function FilterBar({
  search,
  onSearch,
  placeholder = "Cari…",
  onOpenFilter,
  activeFilters = [],
  onRemoveFilter,
  onClearFilters,
}: FilterBarProps) {
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="flex-1 min-w-0 h-11 px-3 rounded-lg border border-aurum-border bg-aurum-surface font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent"
        />
        {onOpenFilter && (
          <button
            type="button"
            onClick={onOpenFilter}
            className="h-11 px-4 shrink-0 rounded-lg border border-aurum-border bg-aurum-surface font-body text-sm font-semibold text-aurum-text hover:border-aurum-accent"
          >
            Filter
            {activeFilters.length > 0 && (
              <span className="ml-1.5 tabular-nums text-aurum-accent">{activeFilters.length}</span>
            )}
          </button>
        )}
      </div>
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
