import { PageHeader } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

export default function PlanScreen({
  title,
  note,
  onBack,
  action,
  footer,
  children,
}: {
  title: string;
  note?: string;
  onBack: () => void;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  useBackButtonClose(true, onBack);

  return createPortal(
    <section
      aria-label={title}
      className="fixed inset-0 md:left-64 z-50 flex flex-col bg-aurum-bg text-aurum-text"
    >
      <div className="shrink-0 md:px-4">
        <PageHeader title={title} onBack={onBack} action={action} hideSearch />
        {note && (
          <p className="px-4 pb-2 -mt-1 font-body text-sm font-semibold text-aurum-text-muted">
            {note}
          </p>
        )}
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 md:px-8 pb-8 pt-1">{children}</div>
      {footer && (
        <div className="shrink-0 flex flex-wrap items-center gap-2 px-4 md:px-8 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-aurum-surface border-t border-aurum-border">
          {footer}
        </div>
      )}
    </section>,
    document.body,
  );
}
