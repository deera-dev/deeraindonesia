import { useEffect, useLayoutEffect, useRef, useState } from "react";

export function fitChips(
  widths: number[],
  moreWidth: number,
  gap: number,
  available: number,
  active: number,
): number[] | null {
  const total = widths.reduce((s, w) => s + w, 0) + gap * Math.max(widths.length - 1, 0);
  if (available <= 0 || total <= available) return null;
  const budget = available - moreWidth - gap;
  const shown: number[] = [];
  let used = 0;
  for (let i = 0; i < widths.length; i++) {
    const w = (widths[i] ?? 0) + (shown.length ? gap : 0);
    if (used + w > budget) break;
    shown.push(i);
    used += w;
  }
  if (active >= 0 && !shown.includes(active)) {
    const aw = widths[active] ?? 0;
    while (shown.length && used + gap + aw > budget) {
      const last = shown.pop() as number;
      used -= (widths[last] ?? 0) + (shown.length ? gap : 0);
    }
    shown.push(active);
  }
  return shown;
}

export function useFitChips(active: number, key: string) {
  const rowRef = useRef<HTMLDivElement>(null);
  const sizes = useRef({ items: [] as number[], more: 0, gap: 0 });
  const [fontTick, setFontTick] = useState(0);
  const [measured, setMeasured] = useState<string | null>(null);
  const [shown, setShown] = useState<number[] | null>(null);
  const [need, setNeed] = useState<number | null>(null);
  const tag = `${key}#${fontTick}`;
  const measuring = measured !== tag;

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    if (measured !== tag) {
      const kids = Array.from(row.querySelectorAll<HTMLElement>("[data-chip]"));
      const more = row.querySelector<HTMLElement>("[data-chip-more]");
      sizes.current = {
        items: kids.map((k) => k.offsetWidth),
        more: more?.offsetWidth ?? 0,
        gap: Number.parseFloat(getComputedStyle(row).columnGap) || 0,
      };
      const { items, gap } = sizes.current;
      const cs = getComputedStyle(row);
      const pad =
        (Number.parseFloat(cs.paddingLeft) || 0) + (Number.parseFloat(cs.paddingRight) || 0);
      const wide = items.reduce((s, w) => s + w, 0) + gap * Math.max(items.length - 1, 0);
      setNeed(wide ? wide + pad + items.length : null);
      setMeasured(tag);
      return;
    }
    const calc = () => {
      const { items, more, gap } = sizes.current;
      const cs = getComputedStyle(row);
      const pad =
        (Number.parseFloat(cs.paddingLeft) || 0) + (Number.parseFloat(cs.paddingRight) || 0);
      // From lg a row can be exactly as wide as its chips, and whole-pixel widths can add up to a bit more.
      const slack = window.innerWidth >= 1024 ? items.length : 0;
      const next = fitChips(items, more, gap, row.clientWidth - pad + slack, active);
      setShown((prev) => (String(prev) === String(next) ? prev : next));
    };
    calc();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(calc);
    ro?.observe(row);
    return () => ro?.disconnect();
  }, [tag, measured, active]);

  useEffect(() => {
    let alive = true;
    document.fonts?.ready
      .then(() => {
        if (alive) setFontTick((t) => t + 1);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return {
    rowRef,
    shown: measuring ? null : shown,
    measuring,
    /** Width at which every chip fits, padding included. */
    need,
  };
}
