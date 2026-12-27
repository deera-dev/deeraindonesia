import { type KeyboardEvent, type ReactNode, useState } from "react";
import { useFitChips } from "./fitChips";
import { Modal } from "./Modal";

export interface ChipItem<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: ReactNode;
}

interface ChipRowProps<T extends string> {
  items: ChipItem<T>[];
  value: T | null;
  onChange: (value: T) => void;
  label: string;
}

export const chipClass = (active: boolean) =>
  `inline-flex flex-none items-center gap-1.5 min-h-10 px-3 rounded-full border font-body text-sm font-semibold whitespace-nowrap transition ${
    active
      ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
      : "bg-aurum-surface border-aurum-border text-aurum-text hover:border-aurum-border-strong"
  }`;

export function Count({ n, active }: { n?: number; active: boolean }) {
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

type Mode = "nav" | "radio" | "pressed";

interface OneLineChipsProps<T extends string> extends ChipRowProps<T> {
  mode: Mode;
  onIntent?: (value: T) => void;
  moreLabel?: string;
}

export function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function OneLineChips<T extends string>({
  items,
  value,
  onChange,
  label,
  mode,
  onIntent,
  moreLabel = "Lainnya",
}: OneLineChipsProps<T>) {
  const [sheet, setSheet] = useState(false);
  const active = items.findIndex((t) => t.value === value);
  const key = items.map((t) => `${t.value}:${t.label}:${t.count ?? ""}`).join("|");
  const { rowRef, shown, measuring } = useFitChips(active, key);
  const visible = shown ? shown.map((i) => items[i] as ChipItem<T>) : items;
  const hidden = shown ? items.filter((_, i) => !shown.includes(i)) : [];
  const hiddenCount = hidden.reduce((s, t) => s + (t.count && t.count > 0 ? t.count : 0), 0);

  const attrs = (it: ChipItem<T>, i: number) => {
    const on = it.value === value;
    if (mode === "nav") return { "aria-current": on ? ("page" as const) : undefined };
    if (mode === "pressed") return { "aria-pressed": on };
    return {
      role: "radio",
      "aria-checked": on,
      tabIndex: on || (value === null && i === 0) ? 0 : -1,
    };
  };

  const choose = (v: T) => {
    setSheet(false);
    onChange(v);
  };

  return (
    <>
      <div
        ref={rowRef}
        className="relative flex flex-nowrap gap-1.5 min-w-0 overflow-hidden"
        {...(mode === "radio"
          ? {
              role: "radiogroup",
              onKeyDown: (e: KeyboardEvent<HTMLElement>) => arrowMove(e, items, value, onChange),
            }
          : mode === "pressed"
            ? { role: "group" }
            : {})}
        aria-label={mode === "nav" ? undefined : label}
      >
        {measuring && (
          <span
            data-chip-more
            aria-hidden="true"
            className={`${chipClass(false)} invisible absolute`}
          >
            {moreLabel}
            <Count n={99} active={false} />
            <Chevron />
          </span>
        )}
        {visible.map((it, i) => {
          const on = it.value === value;
          return (
            <button
              key={it.value}
              type="button"
              data-chip
              {...attrs(it, i)}
              onClick={() => onChange(it.value)}
              onPointerDown={onIntent && !on ? () => onIntent(it.value) : undefined}
              className={chipClass(on)}
            >
              {it.icon}
              {it.label}
              <Count n={it.count} active={on} />
            </button>
          );
        })}
        {hidden.length > 0 && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setSheet(true)}
            className={chipClass(false)}
          >
            {moreLabel}
            <Count n={hiddenCount} active={false} />
            <Chevron />
          </button>
        )}
      </div>
      <Modal open={sheet} title={label} onClose={() => setSheet(false)}>
        <div className="flex flex-col gap-1 px-3 pb-4">
          {hidden.map((it) => (
            <button
              key={it.value}
              type="button"
              onClick={() => choose(it.value)}
              onPointerDown={onIntent ? () => onIntent(it.value) : undefined}
              className="flex items-center justify-between gap-3 min-h-12 px-4 py-3 rounded-2xl text-left font-body text-base font-semibold text-aurum-text hover:bg-aurum-surface-raised"
            >
              <span className="inline-flex items-center gap-2">
                {it.icon}
                {it.label}
              </span>
              <Count n={it.count} active={false} />
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}

export interface ChipNavProps<T extends string> extends ChipRowProps<T> {
  onIntent?: (value: T) => void;
}

export function ChipNav<T extends string>({
  items,
  value,
  onChange,
  label,
  onIntent,
}: ChipNavProps<T>) {
  return (
    <nav aria-label={label} className="px-4 py-2 bg-aurum-bg border-b border-aurum-border">
      <OneLineChips
        mode="nav"
        items={items}
        value={value}
        onChange={onChange}
        label={label}
        onIntent={onIntent}
      />
    </nav>
  );
}

export type ChipSelectProps<T extends string> = ChipRowProps<T>;

export function ChipSelect<T extends string>(props: ChipSelectProps<T>) {
  return <OneLineChips mode="radio" {...props} />;
}
