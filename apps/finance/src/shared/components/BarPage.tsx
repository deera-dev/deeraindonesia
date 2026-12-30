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
    <div
      data-bar-page={hasBar}
      className={`flex flex-col min-h-[calc(100dvh-11.5rem)] md:min-h-0 ${hasBar ? "lg:-mb-6" : ""}`}
    >
      <div className="flex-1 min-w-0 pb-4">{children}</div>
      {hasBar && (
        // On a laptop this strip hides the rows that scroll behind the rounded bar.
        <div className="contents lg:block lg:sticky lg:z-30 lg:bottom-[var(--aurum-kb-h,0px)] lg:pt-2 lg:pb-6 lg:bg-aurum-bg">
          <StickyActions
            summary={summary}
            total={total}
            className="-mx-3 md:mx-0 md:rounded-[22px] md:border-t-0"
          >
            {bar}
          </StickyActions>
        </div>
      )}
    </div>
  );
}
