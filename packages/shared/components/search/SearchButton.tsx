import { Search } from "lucide-react";
import { useSearchDialog } from "../../features/search/hooks";

export function SearchButton({ className = "" }: { className?: string }) {
  const { isReady, setOpen } = useSearchDialog();
  if (!isReady) return null;
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Cari apa saja"
      className={`w-11 h-11 shrink-0 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text ${className}`}
    >
      <Search size={22} aria-hidden="true" />
    </button>
  );
}

const isMac = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

export function SearchField({ className = "" }: { className?: string }) {
  const { isReady, setOpen } = useSearchDialog();
  if (!isReady) return null;
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={`flex items-center gap-2 min-h-11 px-4 rounded-full bg-aurum-surface-raised text-left font-body text-sm text-aurum-text-muted hover:text-aurum-text ${className}`}
    >
      <Search size={18} aria-hidden="true" className="shrink-0" />
      <span className="flex-1 truncate">Cari apa saja</span>
      <kbd className="hidden md:block font-body text-xs whitespace-nowrap">
        {isMac() ? "⌘K" : "Ctrl K"}
      </kbd>
    </button>
  );
}
