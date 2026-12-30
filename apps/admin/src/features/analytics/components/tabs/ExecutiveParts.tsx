import { Fold } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import type { ReactNode } from "react";

export function ListRow({
  title,
  detail,
  dotClassName,
}: {
  title: ReactNode;
  detail?: ReactNode;
  dotClassName?: string;
}) {
  return (
    <div className="flex items-start gap-2.5 py-2.5">
      {dotClassName && (
        <span className={`flex-shrink-0 w-2.5 h-2.5 rounded-full mt-1 ${dotClassName}`} />
      )}
      <div className="min-w-0">
        <p className="text-base font-semibold text-aurum-text break-words">{title}</p>
        {detail && <p className="text-sm text-aurum-text-muted break-words">{detail}</p>}
      </div>
    </div>
  );
}

export function TextList({
  items,
  emptyMessage,
  bulletClassName = "bg-aurum-accent",
}: {
  items: readonly ReactNode[];
  emptyMessage: string;
  bulletClassName?: string;
}) {
  if (!items.length) {
    return <p className="text-sm text-aurum-text-muted py-3">{emptyMessage}</p>;
  }
  return (
    <ul className="space-y-2.5">
      {items.map((text, i) => (
        <li key={i} className="flex items-start gap-2.5 text-sm text-aurum-text break-words">
          <span className={`flex-shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full ${bulletClassName}`} />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

export function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  const isWide = useWideScreen(TABLE_WIDTH);
  return (
    <Fold
      defaultOpen={isWide}
      title={
        <>
          {title}
          {note && <span className="ml-2 text-sm font-semibold text-aurum-text-muted">{note}</span>}
        </>
      }
    >
      {children}
    </Fold>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="text-sm text-aurum-text-muted py-3">{children}</p>
);
