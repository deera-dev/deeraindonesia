import { type ReactNode, useId, useState } from "react";

export interface FoldProps {
  title: ReactNode;
  /** What the closed section holds, e.g. "3 warna, 24 pcs". */
  summary?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

/** Section that starts closed and still says what is inside. */
export function Fold({ title, summary, defaultOpen = false, children }: FoldProps) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className="rounded-[22px] bg-aurum-surface">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="w-full min-h-14 px-4 flex items-center gap-3 text-left font-body"
        >
          <span className="flex-1 min-w-[45%] text-base font-extrabold text-aurum-text">
            {title}
          </span>
          {summary !== undefined && (
            <span className="min-w-0 truncate text-sm font-semibold tabular-nums text-aurum-text-muted">
              {summary}
            </span>
          )}
          <svg
            viewBox="0 0 16 16"
            width="16"
            height="16"
            aria-hidden="true"
            className={`shrink-0 text-aurum-text-muted transition-transform ${open ? "rotate-180" : ""}`}
          >
            <path
              d="M3 6l5 5 5-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </h2>
      {open && (
        <div id={id} className="px-4 pb-4">
          {children}
        </div>
      )}
    </section>
  );
}
