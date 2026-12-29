import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

export interface InfoTipProps {
  text: string;
  label?: string;
}

/** Room kept between the bubble and the screen edge. */
const EDGE = 12;

export function InfoTip({ text, label = "Penjelasan" }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const id = useId();

  // The icon can sit near either edge, so move the bubble back inside the screen.
  useLayoutEffect(() => {
    const tip = tipRef.current;
    if (!open || !tip) return;
    const { left, right } = tip.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const shift = left < EDGE ? EDGE - left : Math.min(0, width - EDGE - right);
    if (shift !== 0) tip.style.marginLeft = `${shift}px`;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={ref} className="relative inline-flex align-middle">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        className="w-11 h-11 -m-3 inline-flex items-center justify-center rounded-full text-aurum-text-muted hover:text-aurum-text"
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 7.2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="8" cy="4.9" r="0.9" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <span
          ref={tipRef}
          id={id}
          role="tooltip"
          className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-2 w-64 max-w-[80vw] p-3 rounded-[var(--radius-sm)] bg-aurum-surface border border-aurum-border shadow-[var(--shadow-md)] font-body text-sm font-normal normal-case tracking-normal text-aurum-text"
        >
          {text}
        </span>
      )}
    </span>
  );
}
