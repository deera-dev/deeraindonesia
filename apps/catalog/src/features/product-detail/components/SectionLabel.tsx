import type { ReactNode } from "react";

export default function SectionLabel({
  children,
  aside,
}: {
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 font-body text-sm text-aurum-text-muted">
      <h2 className="font-bold">{children}</h2>
      {aside && <span className="font-semibold tabular-nums">{aside}</span>}
    </div>
  );
}
