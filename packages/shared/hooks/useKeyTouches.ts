import { type RefObject, useEffect, useRef } from "react";

const HOLD_DELAY = 400;
const HOLD_REPEAT = 70;
const WORDS_AFTER = 14;
const SLACK = 10;
const SLIDE_START = 24;
const SLIDE_STEP = 9;

export interface KeyActions {
  /** A key was typed. */
  onKey: (key: string) => void;
  onDelete: (wholeWord: boolean) => void;
  /** The finger slides over the space bar. */
  onSlide: (by: number) => void;
  /** The key under a finger, to draw it bigger. */
  onPreview: (key: HTMLElement | null) => void;
}

interface Touch {
  key: HTMLElement;
  startX: number;
  /** Set once a finger on the space bar moves the caret instead. */
  slideX: number | null;
}

/** Keys that answer when the finger lands; the others wait until it lifts. */
const INSTANT = ["shift", "symbols", "letters", "delete"];
const nameOf = (el: HTMLElement) => el.dataset.key ?? "";

function distance(el: HTMLElement, x: number, y: number) {
  const r = el.getBoundingClientRect();
  const dx = Math.max(r.left - x, 0, x - r.right);
  const dy = Math.max(r.top - y, 0, y - r.bottom);
  return Math.hypot(dx, dy);
}

/**
 * Follows every finger by itself, so typing with two thumbs loses nothing: a second
 * finger that lands first types the key still under the first one.
 */
export function useKeyTouches(ref: RefObject<HTMLElement | null>, actions: KeyActions) {
  const latest = useRef(actions);
  latest.current = actions;

  useEffect(() => {
    const board = ref.current;
    if (!board) return;
    const touches = new Map<number, Touch>();
    let hold: ReturnType<typeof setTimeout> | undefined;
    let lastTouch = Number.NEGATIVE_INFINITY;

    function keyAt(x: number, y: number): HTMLElement | null {
      let best: HTMLElement | null = null;
      let nearest = Number.POSITIVE_INFINITY;
      for (const el of board?.querySelectorAll<HTMLElement>("[data-key]") ?? []) {
        const d = distance(el, x, y);
        if (d < nearest) {
          nearest = d;
          best = el;
        }
      }
      return best;
    }
    function press(key: HTMLElement) {
      key.dataset.down = "";
      latest.current.onPreview(key);
    }
    function lift(key: HTMLElement) {
      delete key.dataset.down;
      latest.current.onPreview(null);
    }
    function type(id: number) {
      const touch = touches.get(id);
      if (!touch) return;
      touches.delete(id);
      lift(touch.key);
      if (touch.slideX === null && !INSTANT.includes(nameOf(touch.key))) {
        latest.current.onKey(nameOf(touch.key));
      }
    }
    function repeatDelete(count: number) {
      latest.current.onDelete(count >= WORDS_AFTER);
      const wait = count === 0 ? HOLD_DELAY : count >= WORDS_AFTER ? HOLD_REPEAT * 3 : HOLD_REPEAT;
      hold = setTimeout(() => repeatDelete(count + 1), wait);
    }

    function onDown(e: PointerEvent) {
      e.preventDefault();
      if (e.button > 0) return;
      const onKey = (e.target as Element).closest<HTMLElement>("[data-key]");
      const key = onKey ?? keyAt(e.clientX, e.clientY);
      if (!key) return;
      for (const id of [...touches.keys()]) type(id);
      clearTimeout(hold);
      touches.set(e.pointerId, { key, startX: e.clientX, slideX: null });
      press(key);
      const name = nameOf(key);
      if (name === "delete") repeatDelete(0);
      else if (INSTANT.includes(name)) latest.current.onKey(name);
    }
    function onMove(e: PointerEvent) {
      const touch = touches.get(e.pointerId);
      if (!touch) return;
      const name = nameOf(touch.key);
      if (name === "space") {
        if (touch.slideX === null) {
          if (Math.abs(e.clientX - touch.startX) >= SLIDE_START) touch.slideX = e.clientX;
          return;
        }
        const steps = Math.trunc((e.clientX - touch.slideX) / SLIDE_STEP);
        touch.slideX += steps * SLIDE_STEP;
        if (steps) latest.current.onSlide(steps);
        return;
      }
      if (INSTANT.includes(name) || distance(touch.key, e.clientX, e.clientY) < SLACK) return;
      const key = keyAt(e.clientX, e.clientY);
      if (!key || key === touch.key || nameOf(key).length > 1) return;
      lift(touch.key);
      touch.key = key;
      press(key);
    }
    function onUp(e: PointerEvent) {
      if (!touches.has(e.pointerId)) return;
      clearTimeout(hold);
      lastTouch = performance.now();
      type(e.pointerId);
    }
    function onCancel(e: PointerEvent) {
      const touch = touches.get(e.pointerId);
      if (!touch) return;
      clearTimeout(hold);
      touches.delete(e.pointerId);
      lift(touch.key);
    }
    // Screen readers send a click without a touch.
    function onClick(e: MouseEvent) {
      const key = (e.target as Element).closest<HTMLElement>("[data-key]");
      if (!key || performance.now() - lastTouch < 700) return;
      if (nameOf(key) === "delete") latest.current.onDelete(false);
      else latest.current.onKey(nameOf(key));
    }
    const noDefault = (e: Event) => e.cancelable && e.preventDefault();

    board.addEventListener("pointerdown", onDown);
    board.addEventListener("touchstart", noDefault, { passive: false });
    board.addEventListener("click", onClick);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    return () => {
      clearTimeout(hold);
      board.removeEventListener("pointerdown", onDown);
      board.removeEventListener("touchstart", noDefault);
      board.removeEventListener("click", onClick);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, [ref]);
}
