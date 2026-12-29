import { StickyActions, type StickyActionsProps } from "@deera/shared/components/aurum";
import type { ReactNode } from "react";

interface BarPageProps {
  children: ReactNode;
  bar?: ReactNode;
  summary?: StickyActionsProps["summary"];
  total?: StickyActionsProps["total"];
}

/** Page content with a bottom bar that stays above the dock, also when the content is short. */
export default function BarPage({ children, bar, summary, total }: BarPageProps) {
  const hasBar = Boolean(bar) || total !== undefined;
  return (
    <div data-bar-page={hasBar} className="flex flex-col min-h-[calc(100dvh-11.5rem)] md:min-h-0">
      <div className="flex-1 min-w-0 pb-4">{children}</div>
      {hasBar && (
        <StickyActions
          summary={summary}
          total={total}
          className="-mx-3 md:mx-0 md:rounded-[22px] md:border-t-0"
        >
          {bar}
        </StickyActions>
      )}
    </div>
  );
}
