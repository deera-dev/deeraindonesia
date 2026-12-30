import type { ReactNode } from "react";
import { useSearchDialog } from "../../features/search/hooks";
import { SearchButton } from "../search/SearchButton";

export interface PageHeaderProps {
  title: string;
  /** @deprecated Tidak ditampilkan lagi. Penjelasan pindah ke InfoTip. */
  description?: string;
  count?: number;
  onBack?: () => void;
  action?: ReactNode;
  menu?: ReactNode;
  hideSearch?: boolean;
}

export function PageHeader({ title, count, onBack, action, menu, hideSearch }: PageHeaderProps) {
  const showSearch = useSearchDialog().hasHeaderButton && !hideSearch;
  return (
    <header className="flex items-center gap-3 px-4 pt-3 pb-2 min-h-14 bg-aurum-bg">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali"
          className="-ml-2 w-11 h-11 shrink-0 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text"
        >
          <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
            <path
              d="M10 3L5 8l5 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
      <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-2">
        <h1 className="font-display text-[19px] sm:text-[22px] leading-tight text-aurum-text line-clamp-2 break-words">
          {title}
        </h1>
        {count !== undefined && count > 0 && (
          <span className="shrink-0 min-w-6 px-2 py-0.5 rounded-full text-xs font-semibold text-center tabular-nums bg-aurum-accent-soft text-aurum-accent">
            {count}
          </span>
        )}
      </div>
      {(action || menu || showSearch) && (
        <div className="flex items-center gap-2 shrink-0">
          {showSearch && <SearchButton className="md:hidden" />}
          {action}
          {menu}
        </div>
      )}
    </header>
  );
}
