import { RectangleVertical, Search } from "lucide-react";
import type { ReactNode } from "react";

interface CatalogHeaderProps {
  onSearch: () => void;
  /** Left out while there is no product to show. */
  onShowSlides?: () => void;
  menu: ReactNode;
  children: ReactNode;
}

export default function CatalogHeader({
  onSearch,
  onShowSlides,
  menu,
  children,
}: CatalogHeaderProps) {
  return (
    <header className="sticky top-0 z-50 pt-3 pb-2 bg-aurum-bg">
      <div className="flex items-center gap-2 px-4 mb-2 sm:px-8">
        <button
          type="button"
          onClick={onSearch}
          className="flex-1 min-w-0 h-12 px-4 flex items-center gap-2.5 rounded-full bg-aurum-surface font-body text-base text-left text-aurum-text-muted"
        >
          <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="truncate">Cari kode atau bahan</span>
        </button>
        {onShowSlides && (
          <button
            type="button"
            onClick={onShowSlides}
            aria-label="Tampilan satu foto penuh"
            className="w-12 h-12 shrink-0 flex items-center justify-center rounded-full bg-aurum-surface text-aurum-text"
          >
            <RectangleVertical className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
        {menu}
      </div>
      {children}
    </header>
  );
}
