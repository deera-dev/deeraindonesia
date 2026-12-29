import { useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../../features/auth/hooks";
import {
  findPlaces,
  type SearchGroup,
  type SearchItem,
  type SearchPlace,
  type SearchResults,
  useDebouncedValue,
  useRecentSearches,
  useSearchDialog,
  useSearchShortcut,
} from "../../features/search/hooks";
import { useBackButtonClose } from "../../hooks/useBackButtonClose";
import SearchResultList, { optionId, useExpandedGroups, visibleItems } from "./SearchResultList";

export interface GlobalSearchProps {
  places: SearchPlace[];
  useResults: (query: string, settledQuery: string) => SearchResults;
  examples: string;
  hasHeaderButton?: boolean;
}

const INSTANT_GROUPS = ["recent", "quick", "places", "products"];

function placeItem(place: SearchPlace): SearchItem {
  return { ...place, key: `place-${place.id}` };
}

function SearchDialog({
  places,
  useResults,
  examples,
  onClose,
}: Pick<GlobalSearchProps, "places" | "useResults" | "examples"> & { onClose: () => void }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setTarget } = useSearchDialog();
  const recent = useRecentSearches();
  const [text, setText] = useState("");
  const [pointed, setPointed] = useState<string | null>(null);
  const [enterFor, setEnterFor] = useState<string | null>(null);
  const query = text.trim();
  const settledQuery = useDebouncedValue(query);
  const results = useResults(query, settledQuery);
  const { expanded, expand } = useExpandedGroups(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef(document.activeElement);

  useBackButtonClose(true, onClose);

  useEffect(() => {
    inputRef.current?.focus();
    const opener = openerRef.current;
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  const owner = user?.id ?? "";
  const groups = useMemo<SearchGroup[]>(() => {
    if (!query) {
      const recentItems = recent.owner === owner ? recent.items : [];
      const iconOf = (page: string) =>
        places.find((p) => {
          const known = p.target?.page;
          return known && (known === page || (known !== "/" && page.startsWith(`${known}/`)));
        })?.Icon;
      return [
        {
          key: "recent",
          label: "Terakhir dibuka",
          items: recentItems.flatMap((r, i) => {
            const Icon = iconOf(r.target.page);
            return Icon ? [{ ...r, key: `recent-${i}`, Icon }] : [];
          }),
        },
        {
          key: "quick",
          label: "Sering dipakai",
          items: places.filter((p) => p.quick).map(placeItem),
        },
      ].filter((g) => g.items.length > 0);
    }
    const found = findPlaces(places, query);
    const pages = { key: "places", label: "Halaman & fitur", items: found.places.map(placeItem) };
    const records = results.groups.filter((g) => g.items.length > 0);
    if (pages.items.length === 0) return records;
    return found.exact ? [pages, ...records] : [...records, pages];
  }, [query, places, results.groups, recent.items, recent.owner, owner]);

  const options = groups.flatMap((g) => visibleItems(g, expanded));
  const active = options.find((o) => o.key === pointed) ?? options[0] ?? null;
  const isWaiting = results.loading || query !== settledQuery;

  async function pick(item: SearchItem) {
    if (item.run) {
      onClose();
      item.run();
      return;
    }
    if (!item.target) return;
    const group = groups.find((g) => g.items.includes(item));
    const isRecord = !item.key.startsWith("place-") && !item.key.startsWith("recent-");
    const detail = isRecord ? group?.label : item.detail;
    recent.add(owner, { title: item.title, detail, target: item.target });
    setTarget(item.target);
    await navigate({ to: item.target.page });
    onClose();
  }

  function pressEnter() {
    if (!active) return;
    const group = groups.find((g) => g.items.includes(active));
    if (isWaiting && !INSTANT_GROUPS.includes(group?.key ?? "")) setEnterFor(query);
    else pick(active);
  }

  const pressEnterRef = useRef(pressEnter);
  pressEnterRef.current = pressEnter;
  useEffect(() => {
    if (enterFor === null || isWaiting) return;
    setEnterFor(null);
    if (enterFor === query) pressEnterRef.current();
  }, [enterFor, isWaiting, query]);

  function movePointer(step: number) {
    if (options.length === 0) return;
    const at = options.findIndex((o) => o.key === active?.key);
    const next = options[(at + step + options.length) % options.length]!;
    setPointed(next.key);
    document.getElementById(optionId(next.key))?.scrollIntoView?.({ block: "nearest" });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      movePointer(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Enter" && e.target === inputRef.current) {
      e.preventDefault();
      pressEnter();
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex justify-center md:items-start md:pt-[10vh]"
      role="presentation"
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cari apa saja"
        onKeyDown={onKeyDown}
        className="aurum-modal !max-w-2xl !max-h-full h-[100dvh] !rounded-none before:!hidden md:h-auto md:!max-h-[min(76vh,100%)] md:!rounded-3xl"
      >
        <div className="flex items-center gap-2 p-3 pt-[calc(0.75rem+env(safe-area-inset-top))] md:pt-3 border-b border-aurum-border">
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={active ? optionId(active.key) : undefined}
            aria-label="Cari apa saja"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setPointed(null);
            }}
            placeholder="Cari apa saja"
            autoComplete="off"
            autoCapitalize="none"
            enterKeyHint="go"
            className="flex-1 min-w-0 h-12 px-5 rounded-full border border-transparent bg-aurum-surface-raised font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div
          aria-busy={isWaiting}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        >
          {!query && (
            <p className="px-3 pb-3 font-body text-sm text-aurum-text-muted">{examples}</p>
          )}
          {results.isGuess && query && (
            <p role="status" className="px-3 pb-3 font-body text-sm text-aurum-text-muted">
              Tidak ada yang persis. Mungkin maksudnya ini:
            </p>
          )}
          <SearchResultList
            groups={groups}
            expanded={expanded}
            onExpand={expand}
            activeKey={active?.key ?? null}
            onPick={pick}
            onPoint={setPointed}
            onClearRecent={recent.clear}
          />
          {query && results.note && (
            <p role="status" className="px-3 py-3 font-body text-sm text-aurum-text-muted">
              {results.note}
            </p>
          )}
          {query && isWaiting && !results.failed && (
            <p role="status" className="px-3 py-3 font-body text-sm text-aurum-text-muted">
              Mencari data...
            </p>
          )}
          {query && results.failed && (
            <div role="alert" className="px-3 py-3 font-body text-sm text-aurum-text-muted">
              Sebagian data belum bisa dicari. Periksa internet lalu{" "}
              <button
                type="button"
                onClick={results.retry}
                className="font-semibold text-aurum-accent underline"
              >
                coba lagi
              </button>
              .
            </div>
          )}
          {query && !isWaiting && !results.failed && groups.length === 0 && (
            <div role="status" className="px-3 py-8 text-center font-body">
              <p className="text-base font-semibold text-aurum-text">Tidak ketemu “{query}”</p>
              <p className="mt-1 text-sm text-aurum-text-muted">
                Coba kata yang lebih pendek, atau cek ejaannya. {examples}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function GlobalSearch({
  places,
  useResults,
  examples,
  hasHeaderButton = true,
}: GlobalSearchProps) {
  const { isOpen, setOpen, setReady } = useSearchDialog();
  useSearchShortcut();

  useEffect(() => {
    setReady(true, hasHeaderButton);
    return () => {
      setReady(false, false);
      setOpen(false);
    };
  }, [setReady, setOpen, hasHeaderButton]);

  if (!isOpen) return null;
  return (
    <SearchDialog
      places={places}
      useResults={useResults}
      examples={examples}
      onClose={() => setOpen(false)}
    />
  );
}
