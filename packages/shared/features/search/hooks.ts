import { useEffect, useRef, useState } from "react";
import type { SearchTarget } from "./schema";
import { useSearchStore } from "./store";

export { CREATE_WORDS, codeKey, filterByText, findPlaces, findProducts } from "./match";
export type {
  FoundRecord,
  SearchGroup,
  SearchItem,
  SearchPlace,
  SearchResults,
  SearchTarget,
} from "./schema";
export { useRecentStore as useRecentSearches } from "./store";

export function useSearchDialog() {
  const isOpen = useSearchStore((s) => s.isOpen);
  const isReady = useSearchStore((s) => s.isReady);
  const hasHeaderButton = useSearchStore((s) => s.hasHeaderButton);
  const setOpen = useSearchStore((s) => s.setOpen);
  const setReady = useSearchStore((s) => s.setReady);
  const setTarget = useSearchStore((s) => s.setTarget);
  return { isOpen, isReady, hasHeaderButton, setOpen, setReady, setTarget };
}

export function useSearchTarget(
  page: string,
  apply: (target: SearchTarget) => void,
  isReady = true,
) {
  const target = useSearchStore((s) => s.target);
  const setTarget = useSearchStore((s) => s.setTarget);
  const applyRef = useRef(apply);
  applyRef.current = apply;

  useEffect(() => {
    if (!isReady || target?.page !== page) return;
    setTarget(null);
    applyRef.current(target);
  }, [target, page, isReady, setTarget]);
}

const LOOK_EVERY_MS = 150;
const GIVE_UP_AFTER_MS = 10_000;
const FOUND_CLASS = "aurum-found";

export function highlightRecord(id: string) {
  const startedAt = Date.now();
  const timer = setInterval(() => {
    const el = document.querySelector<HTMLElement>(`[data-record="${CSS.escape(id)}"]`);
    if (!el && Date.now() - startedAt < GIVE_UP_AFTER_MS) return;
    clearInterval(timer);
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    el.classList.add(FOUND_CLASS);
    setTimeout(() => el.classList.remove(FOUND_CLASS), 4000);
  }, LOOK_EVERY_MS);
}

export function useDebouncedValue<T>(value: T, delay = 250): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function isTyping(el: EventTarget | null) {
  return (
    el instanceof HTMLElement &&
    (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
  );
}

const OPEN_LAYER = '[role="dialog"], .fixed.inset-0:not(.pointer-events-none)';

export function useSearchShortcut() {
  const { isOpen, setOpen } = useSearchDialog();
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const isCommand = e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey);
      const isSlash = e.key === "/" && !e.ctrlKey && !e.metaKey && !isTyping(e.target);
      if (!isCommand && !isSlash) return;
      if (!isOpen && document.querySelector(OPEN_LAYER)) return;
      e.preventDefault();
      setOpen(isSlash || !isOpen);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, setOpen]);
}
