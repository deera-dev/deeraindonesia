import { Button } from "@deera/shared/components/aurum";
import type { ReactNode } from "react";

/** Says what could not be loaded, with a way to try again. */
export default function LoadError({
  children,
  onRetry,
}: {
  children: ReactNode;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="my-3 flex items-center justify-between gap-3 rounded-[22px] bg-aurum-danger-soft px-4 py-2"
    >
      <p className="font-body text-sm font-semibold text-aurum-danger">{children}</p>
      <Button variant="outline" size="sm" className="shrink-0" onClick={onRetry}>
        Coba lagi
      </Button>
    </div>
  );
}
