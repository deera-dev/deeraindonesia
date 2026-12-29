import { LayoutGrid } from "lucide-react";

function FilterIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      className="w-[18px] h-[18px]"
      aria-hidden="true"
    >
      <path d="M4 6h16M8 12h8M11 18h2" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      className="w-[18px] h-[18px]"
      aria-hidden="true"
    >
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M19.5 19.5l-4.3-4.3" />
    </svg>
  );
}

interface CatalogTopBarProps {
  hasActiveFilter: boolean;
  onSearch: () => void;
  onFilter: () => void;
  onShowGrid: () => void;
}

const buttonCls =
  "relative h-11 px-3 flex items-center gap-2 border border-aurum-border/30 bg-black/40 backdrop-blur font-body text-sm text-aurum-text/90 hover:border-aurum-accent/70 active:scale-95 transition";

export default function CatalogTopBar({
  hasActiveFilter,
  onSearch,
  onFilter,
  onShowGrid,
}: CatalogTopBarProps) {
  return (
    <div className="fixed top-6 left-6 z-50 flex items-center gap-2">
      <button type="button" onClick={onSearch} className={buttonCls}>
        <SearchIcon />
        Cari
      </button>
      <button
        type="button"
        onClick={onFilter}
        aria-label={hasActiveFilter ? "Filter (ada filter aktif)" : "Filter"}
        className={buttonCls}
      >
        <FilterIcon />
        Filter
        {hasActiveFilter && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-aurum-accent"
          />
        )}
      </button>
      <button
        type="button"
        onClick={onShowGrid}
        aria-label="Tampilan dua foto"
        className={buttonCls}
      >
        <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={1.6} aria-hidden="true" />
      </button>
    </div>
  );
}
