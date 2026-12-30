import { type SyntheticEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOneKeyboard } from "../../hooks/useOneKeyboard";
import { holdPadInset, revealField } from "../../lib/keyboardInset";
import { neighbourField } from "../../lib/textField";

export interface QuickNumber {
  label: string;
  value: number;
}

export interface NumberPadProps {
  field: HTMLInputElement;
  /** Key left of 0: "000" for money, "," for decimals. */
  extraKey?: string;
  onKey: (text: string) => void;
  onDelete: () => void;
  onClear: () => void;
  /** Replaces the clear key; holding delete still empties the field. */
  onSign?: () => void;
  onDone?: () => void;
  /** The phone's keyboard won't close, so the field is its to use. */
  onStuck: () => void;
  /** Whole values in a row above the digits. */
  quick?: QuickNumber[];
  onQuick?: (value: number) => void;
}

const HOLD_DELAY = 400;
const HOLD_REPEAT = 80;
/** A click this soon after a touch belongs to that touch. */
const CLICK_AFTER_TOUCH = 700;
/** A choice touched this soon after a key is a slip while typing. */
export const SLIP = 200;

const key = "h-12 rounded-2xl font-body font-bold touch-manipulation select-none active:opacity-60";
const digitKey = `${key} bg-aurum-surface text-[22px] text-aurum-text`;
const sideKey = `${key} bg-aurum-surface-raised text-[15px] text-aurum-text disabled:opacity-40`;

/** Next number field in the same dialog, form or page, or the text field after the last one. */
export function nextNumberField(field: HTMLElement): HTMLElement | null {
  const scope = field.closest('[role="dialog"], form, main') ?? document.body;
  const all = Array.from(
    scope.querySelectorAll<HTMLInputElement>("input[data-number-field]:not([disabled])"),
  );
  const at = all.indexOf(field as HTMLInputElement);
  return (at >= 0 && all[at + 1]) || neighbourField(field, 1);
}

/** Inside an open dialog screen readers skip everything outside it. */
export function padHome(field: HTMLElement): HTMLElement {
  const dialog = field.closest<HTMLElement>('[role="dialog"]');
  if (!dialog) return document.body;
  for (let el: HTMLElement | null = dialog; el; el = el.parentElement) {
    const s = getComputedStyle(el);
    if ([s.transform, s.filter, s.perspective].some((v) => v && v !== "none")) return document.body;
  }
  return dialog;
}

/** Lets the Android back button close the keyboard instead of leaving the page. */
export function useBackCloses(field: HTMLElement) {
  useEffect(() => {
    const Watcher = (window as { CloseWatcher?: new () => EventTarget & { destroy(): void } })
      .CloseWatcher;
    if (!Watcher) return;
    const watcher = new Watcher();
    watcher.addEventListener("close", () => field.blur());
    return () => watcher.destroy();
  }, [field]);
}

const stop = (e: SyntheticEvent) => e.stopPropagation();
const keepFocus = (e: SyntheticEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

export function NumberPad({
  field,
  extraKey,
  onKey,
  onDelete,
  onClear,
  onSign,
  onDone,
  onStuck,
  quick = [],
  onQuick,
}: NumberPadProps) {
  const [home] = useState(() => padHome(field));
  const [next] = useState(() => nextNumberField(field));
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const touchedAt = useRef(Number.NEGATIVE_INFINITY);
  const typedAt = useRef(Number.NEGATIVE_INFINITY);
  const slipped = useRef(false);
  const deleteRef = useRef(onDelete);
  deleteRef.current = onDelete;
  const hasQuick = quick.length > 0;

  useLayoutEffect(() => {
    const release = holdPadInset(hasQuick ? "pad-quick" : "pad");
    revealField(field);
    return release;
  }, [field, hasQuick]);

  useBackCloses(field);
  useOneKeyboard(field, onStuck);

  useEffect(() => () => clearTimeout(hold.current), []);

  function startDelete() {
    typedAt.current = performance.now();
    clearTimeout(hold.current);
    deleteRef.current();
    const repeat = () => {
      deleteRef.current();
      hold.current = setTimeout(repeat, HOLD_REPEAT);
    };
    hold.current = setTimeout(repeat, HOLD_DELAY);
  }
  const endHold = () => clearTimeout(hold.current);
  const markTouch = () => {
    touchedAt.current = performance.now();
  };
  // Touches that overlap never become clicks, so keys type when the finger lands.
  const onScreenReaderClick = (type: () => void) => () => {
    if (performance.now() - touchedAt.current > CLICK_AFTER_TOUCH) type();
  };

  const digit = (d: string) => (
    <button
      key={d}
      type="button"
      tabIndex={-1}
      className={digitKey}
      onPointerDown={() => {
        typedAt.current = performance.now();
        onKey(d);
      }}
      onClick={onScreenReaderClick(() => onKey(d))}
    >
      {d}
    </button>
  );

  return createPortal(
    <div
      role="group"
      aria-label="Keyboard angka"
      data-number-pad
      className="aurum-number-pad"
      onPointerDown={(e) => {
        keepFocus(e);
        markTouch();
      }}
      onPointerUp={markTouch}
      onMouseDown={keepFocus}
      onClick={stop}
      onContextMenu={keepFocus}
    >
      {hasQuick && (
        <div
          className="aurum-number-pad__quick aurum-quick"
          onPointerDown={() => {
            slipped.current = performance.now() - typedAt.current < SLIP;
          }}
        >
          {quick.map((q) => (
            <button
              key={q.label}
              type="button"
              tabIndex={-1}
              className="aurum-quick__pick"
              onClick={() => {
                if (!slipped.current) onQuick?.(q.value);
                slipped.current = false;
              }}
            >
              {q.label}
            </button>
          ))}
        </div>
      )}
      {["1", "2", "3"].map(digit)}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Hapus satu angka"
        className={sideKey}
        onPointerDown={startDelete}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onPointerCancel={endHold}
        onClick={onScreenReaderClick(onDelete)}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" className="mx-auto" aria-hidden="true">
          <path
            d="M9 5h11v14H9l-6-7 6-7zM12 9.5l5 5M17 9.5l-5 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {["4", "5", "6"].map(digit)}
      <button
        type="button"
        tabIndex={-1}
        className={sideKey}
        onPointerDown={() => {
          typedAt.current = performance.now();
        }}
        onClick={onSign ?? onClear}
      >
        {onSign ? "Minus" : "Kosongkan"}
      </button>
      {["7", "8", "9"].map(digit)}
      <button
        type="button"
        tabIndex={-1}
        className={sideKey}
        disabled={!next}
        onClick={() => next?.focus()}
      >
        Lanjut
      </button>
      {extraKey ? digit(extraKey) : <span />}
      {digit("0")}
      <button
        type="button"
        tabIndex={-1}
        className={`${key} col-span-2 bg-aurum-accent text-[17px] text-aurum-on-accent`}
        onClick={() => {
          field.blur();
          onDone?.();
        }}
      >
        Selesai
      </button>
    </div>,
    home,
  );
}
