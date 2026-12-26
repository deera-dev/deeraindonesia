import type { KeyboardEvent } from "react";

export interface ChipItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface ChipRowProps<T extends string> {
  items: ChipItem<T>[];
  value: T | null;
  onChange: (value: T) => void;
  label: string;
}

const chipClass = (active: boolean) =>
  `shrink-0 inline-flex items-center gap-1.5 min-h-11 px-4 rounded-full border font-body text-sm font-semibold whitespace-nowrap transition ${
    active
      ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
      : "bg-aurum-surface border-aurum-border text-aurum-text hover:border-aurum-border-strong"
  }`;

function Count({ n, active }: { n?: number; active: boolean }) {
  if (n === undefined || n <= 0) return null;
  return (
    <span
      className={`min-w-5 px-1.5 rounded-full text-xs tabular-nums ${
        active ? "bg-aurum-on-accent/20" : "bg-aurum-accent-soft text-aurum-accent"
      }`}
    >
      {n}
    </span>
  );
}

function arrowMove<T extends string>(
  e: KeyboardEvent<HTMLElement>,
  items: ChipItem<T>[],
  value: T | null,
  onChange: (v: T) => void,
) {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const i = items.findIndex((t) => t.value === value);
  const next = items[(i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length];
  if (next) onChange(next.value);
}

export type ChipNavProps<T extends string> = ChipRowProps<T>;

export function ChipNav<T extends string>({ items, value, onChange, label }: ChipNavProps<T>) {
  return (
    <nav
      aria-label={label}
      className="flex gap-2 overflow-x-auto px-4 py-2 bg-aurum-bg border-b border-aurum-border [scrollbar-width:none]"
    >
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => onChange(it.value)}
            className={chipClass(active)}
          >
            {it.label}
            <Count n={it.count} active={active} />
          </button>
        );
      })}
    </nav>
  );
}

export type ChipSelectProps<T extends string> = ChipRowProps<T>;

export function ChipSelect<T extends string>({
  items,
  value,
  onChange,
  label,
}: ChipSelectProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => arrowMove(e, items, value, onChange)}
      className="flex flex-wrap gap-2"
    >
      {items.map((it, i) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active || (value === null && i === 0) ? 0 : -1}
            onClick={() => onChange(it.value)}
            className={chipClass(active)}
          >
            {it.label}
            <Count n={it.count} active={active} />
          </button>
        );
      })}
    </div>
  );
}
