import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { matchWords } from "@deera/shared/lib/suggest";
import { LayoutGrid, List, Search, X } from "lucide-react";
import type { ReactNode } from "react";

const iconBtn =
  "shrink-0 w-11 h-11 flex items-center justify-center rounded-full text-aurum-text hover:text-aurum-accent";

export default function SearchBar({
  value,
  onChange,
  words = [],
  showPhotos,
  onShowPhotosChange,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  /** Words the text keyboard offers, best first. */
  words?: string[];
  showPhotos: boolean;
  onShowPhotosChange: (value: boolean) => void;
  /** Buttons after the search field, where the screen has room for them. */
  children?: ReactNode;
}) {
  const inputRef = useFieldPicks(matchWords(words, value));
  const ViewIcon = showPhotos ? List : LayoutGrid;
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-aurum-bg flex-shrink-0">
      <div className="flex-1 min-w-0 flex items-center gap-2 min-h-11 pl-4 pr-0.5 rounded-full bg-aurum-surface focus-within:ring-2 focus-within:ring-aurum-accent">
        <Search size={18} aria-hidden="true" className="shrink-0 text-aurum-text-muted" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          autoComplete="off"
          enterKeyHint="search"
          aria-label="Cari produk"
          placeholder="Cari kode, bahan, warna..."
          className="flex-1 min-w-0 min-h-11 bg-transparent font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none"
        />
        {value && (
          <button
            type="button"
            aria-label="Hapus pencarian"
            onClick={() => onChange("")}
            className={iconBtn}
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label={showPhotos ? "Tampilan baris" : "Tampilan foto"}
        onClick={() => onShowPhotosChange(!showPhotos)}
        className={`${iconBtn} bg-aurum-surface`}
      >
        <ViewIcon size={20} aria-hidden="true" />
      </button>
      {children && (
        // The empty last item is spare width: chips that just fit would be measured as too wide.
        <div className="shrink-0 [&>[role=group]]:after:content-['']">{children}</div>
      )}
    </div>
  );
}
