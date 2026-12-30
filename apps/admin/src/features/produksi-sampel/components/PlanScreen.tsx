import { CloseButton, PageHeader } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useDock } from "@deera/shared/hooks/useDock";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export default function PlanScreen({
  title,
  note,
  onBack,
  action,
  footer,
  dock = false,
  children,
}: {
  title: string;
  note?: string;
  onBack: () => void;
  action?: ReactNode;
  footer?: ReactNode;
  /** On a wide screen it stands beside the board, which stays usable. */
  dock?: boolean;
  children: ReactNode;
}) {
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
      {footer && (
        <div className="shrink-0 flex flex-wrap items-center gap-2 px-4 md:px-8 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-aurum-surface border-t border-aurum-border">
          {footer}
        </div>
      )}
    </section>,
    document.body,
  );
}
