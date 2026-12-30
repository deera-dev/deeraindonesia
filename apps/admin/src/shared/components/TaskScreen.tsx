import { CloseButton, PageHeader, StickyActions } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useDock } from "@deera/shared/hooks/useDock";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export interface TaskScreenProps {
  title: string;
  note?: ReactNode;
  onBack: () => void;
  action?: ReactNode;
  /** Left side of the bottom bar. */
  summary?: ReactNode;
  total?: ReactNode;
  /** Buttons in the bottom bar. */
  footer?: ReactNode;
  /** Shown right above the bottom bar, so it is never off screen. */
  error?: string | null;
  /** For details of a list row: on a wide screen it stands beside the list, which stays usable. */
  dock?: boolean;
  children: ReactNode;
}

/** Full screen for one task: back arrow, scrolling body, bottom bar. */
export default function TaskScreen({
  title,
  note,
  onBack,
  action,
  summary,
  total,
  footer,
  error,
  dock = false,
  children,
}: TaskScreenProps) {
  useBackButtonClose(true, onBack);
  const docked = useDock(dock, "wide");

  return createPortal(
    <section
      aria-label={title}
      data-docked={docked || undefined}
      className={
        docked
          ? "fixed inset-y-0 right-0 z-[45] w-[var(--aurum-dock-w)] flex flex-col border-l border-aurum-border bg-aurum-bg text-aurum-text"
          : "fixed inset-0 md:left-64 z-50 flex flex-col bg-aurum-bg text-aurum-text"
      }
    >
      <div className={docked ? "shrink-0 px-1" : "shrink-0 md:px-4"}>
        <PageHeader
          title={title}
          onBack={docked ? undefined : onBack}
          action={
            docked ? (
              <>
                {action}
                <CloseButton onClick={onBack} />
              </>
            ) : (
              action
            )
          }
          hideSearch
        />
        {note && (
          <p className="px-4 pb-2 -mt-1 font-body text-sm font-semibold text-aurum-text-muted">
            {note}
          </p>
        )}
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 md:px-8 [[data-docked]>&]:px-5 pb-8 pt-1">
        {children}
      </div>
      {error && (
        <p
          role="alert"
          className="shrink-0 px-4 md:px-8 py-2.5 bg-aurum-warning-soft font-body text-sm font-semibold text-aurum-warning"
        >
          {error}
        </p>
      )}
      {footer && (
        <StickyActions
          summary={summary}
          total={total}
          className="!static shrink-0 md:!px-8 !pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        >
          {footer}
        </StickyActions>
      )}
    </section>,
    document.body,
  );
}
