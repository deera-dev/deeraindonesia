import type { ReactNode } from "react";

export interface StickyActionsProps {
  children: ReactNode;
  className?: string;
}

export function StickyActions({ children, className }: StickyActionsProps) {
  return (
    <div
      className={[
        "sticky z-30 bottom-[var(--aurum-nav-h,0px)] flex gap-2 px-4 py-3 bg-aurum-bg/90 backdrop-blur [&>*]:flex-1",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
