import { Check } from "lucide-react";
import { cn } from "../lib/utils";

export function Steps({
  steps,
  current,
  label,
}: {
  steps: readonly string[];
  current: number;
  label: string;
}) {
  return (
    <ol aria-label={label} className="mb-6 flex flex-wrap items-center gap-2">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1 text-xs",
              active && "border-aurum-accent text-aurum-text",
              done && "border-aurum-border text-aurum-text-muted",
              !active && !done && "border-aurum-border text-aurum-text-muted opacity-60",
            )}
          >
            <span
              className={cn(
                "flex h-5 w-5 items-center justify-center rounded-full text-[11px]",
                active ? "bg-aurum-accent text-aurum-on-accent" : "bg-aurum-surface-raised",
              )}
            >
              {done ? <Check className="h-3 w-3" aria-hidden="true" /> : i + 1}
            </span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}
