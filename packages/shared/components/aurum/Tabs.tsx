import { type CSSProperties, type KeyboardEvent, useState } from "react";
import { Chevron } from "./Chips";
import { useFitChips } from "./fitChips";
import { Modal } from "./Modal";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface TabsProps<T extends string> {
  tabs: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}

function TabCount({ n, active }: { n?: number; active: boolean }) {
  if (n === undefined || n <= 0) return null;
  return (
    <span
      className={`ml-1.5 inline-block min-w-5 px-1.5 rounded-full text-xs tabular-nums ${active ? "bg-aurum-lime text-aurum-on-tile" : "bg-aurum-accent-soft text-aurum-accent"}`}
    >
      {n}
    </span>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: TabsProps<T>) {
  const [sheet, setSheet] = useState(false);
  const active = tabs.findIndex((t) => t.value === value);
  const key = tabs.map((t) => `${t.value}:${t.label}:${t.count ?? ""}`).join("|");
  const { rowRef, shown, measuring, need } = useFitChips(active, key);
  const visible = shown ? shown.map((i) => tabs[i] as TabItem<T>) : tabs;
  const hidden = shown ? tabs.filter((_, i) => !shown.includes(i)) : [];

  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = tabs.findIndex((t) => t.value === value);
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
    if (next) onChange(next.value);
  };

  // Spare room is shared out on top of each tab's own width, so a label with a count never gets less than it needs.
  const size = measuring || shown ? "flex-none" : "flex-auto";

  return (
    <>
      <div
        ref={rowRef}
        style={{ "--tabs-w": need ? `${need}px` : undefined } as CSSProperties}
        className="relative flex gap-1 p-1 mx-4 my-2 lg:w-[var(--tabs-w,fit-content)] lg:max-w-[calc(100%-2rem)] rounded-full bg-aurum-surface overflow-hidden"
      >
        <div role="tablist" aria-label={label} onKeyDown={move} className="contents">
          {visible.map((t) => {
            const on = t.value === value;
            return (
              <button
                key={t.value}
                type="button"
                role="tab"
                data-chip
                aria-selected={on}
                tabIndex={on ? 0 : -1}
                onClick={() => onChange(t.value)}
                className={`${size} px-3 lg:px-5 whitespace-nowrap min-h-11 rounded-full font-body text-sm font-bold leading-tight transition ${
                  on
                    ? "bg-aurum-accent text-aurum-on-accent"
                    : "text-aurum-text-muted hover:text-aurum-text"
                }`}
              >
                {t.label}
                <TabCount n={t.count} active={on} />
              </button>
            );
          })}
        </div>
        {measuring && (
          <span
            data-chip-more
            aria-hidden="true"
            className="invisible absolute inline-flex items-center gap-1 px-3 min-h-11 text-sm font-bold whitespace-nowrap"
          >
            Lainnya
            <Chevron />
          </span>
        )}
        {hidden.length > 0 && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setSheet(true)}
            className="flex-none inline-flex items-center gap-1 px-3 min-h-11 rounded-full font-body text-sm font-bold whitespace-nowrap text-aurum-text-muted hover:text-aurum-text"
          >
            Lainnya
            <Chevron />
          </button>
        )}
      </div>
      <Modal open={sheet} title={label} onClose={() => setSheet(false)}>
        <div className="flex flex-col gap-1 px-3 pb-4">
          {hidden.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => {
                setSheet(false);
                onChange(t.value);
              }}
              className="flex items-center justify-between gap-3 min-h-12 px-4 py-3 rounded-2xl text-left font-body text-base font-semibold text-aurum-text hover:bg-aurum-surface-raised"
            >
              <span>{t.label}</span>
              <TabCount n={t.count} active={false} />
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}
