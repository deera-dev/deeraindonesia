import type { ReactNode } from "react";

export interface StickyActionsProps {
  children: ReactNode;
  /** Small line on the left, e.g. "10 kode, 50 pcs". */
  summary?: ReactNode;
  /** Big number under the summary, e.g. the total. */
  total?: ReactNode;
  /** Makes the summary a button, e.g. to open the cart. */
  onSummary?: () => void;
  className?: string;
}

export function StickyActions({
  children,
  summary,
  total,
  onSummary,
  className,
}: StickyActionsProps) {
  const hasSummary = summary !== undefined || total !== undefined;
  const text = (
    <>
      {summary !== undefined && (
        <span className="block truncate text-sm font-semibold text-aurum-text-muted">
          {summary}
        </span>
      )}
      {total !== undefined && (
        <span className="block break-words text-[17px] font-extrabold leading-tight tabular-nums text-aurum-text">
          {total}
        </span>
      )}
    </>
  );
  return (
    <div
      className={[
        "aurum-bar sticky z-30 bottom-[var(--aurum-kb-h,var(--aurum-nav-h,0px))] flex items-center gap-2 px-4 py-2.5",
        hasSummary
          ? "aurum-bar--surface bg-aurum-surface border-t border-aurum-border"
          : "bg-aurum-bg [&>*]:flex-1 lg:justify-end lg:[&>*]:flex-none lg:[&>*]:min-w-[200px]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {hasSummary &&
        (onSummary ? (
          <button
            type="button"
            onClick={onSummary}
            className="flex-1 min-w-0 min-h-11 text-left font-body"
          >
            {text}
          </button>
        ) : (
          <div role="status" className="flex-1 min-w-0 font-body">
            {text}
          </div>
        ))}
      {children}
    </div>
  );
}
