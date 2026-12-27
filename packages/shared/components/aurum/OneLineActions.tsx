import { type ReactNode, useState } from "react";
import { Chevron, Count, chipClass } from "./Chips";
import { useFitChips } from "./fitChips";
import { Modal } from "./Modal";

export interface ActionItem {
  key: string;
  label: ReactNode;
  onClick: () => void;
  pressed?: boolean;
  danger?: boolean;
  disabled?: boolean;
  count?: number;
  testId?: string;
}

export interface OneLineActionsProps {
  items: ActionItem[];
  label: string;
  moreLabel?: string;
  chipClassName?: (active: boolean) => string;
}

export function OneLineActions({
  items,
  label,
  moreLabel = "Lainnya",
  chipClassName = chipClass,
}: OneLineActionsProps) {
  const [sheet, setSheet] = useState(false);
  const active = items.findIndex((t) => t.pressed);
  const key = items
    .map((t) => `${t.key}:${typeof t.label === "string" ? t.label : ""}:${t.count ?? ""}`)
    .join("|");
  const { rowRef, shown, measuring } = useFitChips(active, key);
  const visible = shown ? shown.map((i) => items[i] as ActionItem) : items;
  const hidden = shown ? items.filter((_, i) => !shown.includes(i)) : [];
  const hiddenCount = hidden.reduce((s, t) => s + (t.count && t.count > 0 ? t.count : 0), 0);

  return (
    <>
      <div
        ref={rowRef}
        role="group"
        aria-label={label}
        className="relative flex flex-nowrap gap-1.5 min-w-0 overflow-hidden"
      >
        {measuring && (
          <span
            data-chip-more
            aria-hidden="true"
            className={`${chipClassName(false)} flex-none whitespace-nowrap inline-flex items-center gap-1.5 invisible absolute`}
          >
            {moreLabel}
            <Count n={99} active={false} />
            <Chevron />
          </span>
        )}
        {visible.map((it) => (
          <button
            key={it.key}
            type="button"
            data-chip
            data-testid={it.testId}
            aria-pressed={it.pressed === undefined ? undefined : it.pressed}
            disabled={it.disabled}
            onClick={it.onClick}
            className={`${chipClassName(!!it.pressed)} ${it.danger ? "!text-aurum-danger" : ""} flex-none whitespace-nowrap inline-flex items-center gap-1.5 disabled:opacity-50`}
          >
            {it.label}
            <Count n={it.count} active={!!it.pressed} />
          </button>
        ))}
        {hidden.length > 0 && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setSheet(true)}
            className={`${chipClassName(false)} flex-none whitespace-nowrap inline-flex items-center gap-1.5`}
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
              key={it.key}
              type="button"
              data-testid={it.testId}
              aria-pressed={it.pressed === undefined ? undefined : it.pressed}
              disabled={it.disabled}
              onClick={() => {
                setSheet(false);
                it.onClick();
              }}
              className={`flex items-center justify-between gap-3 min-h-12 px-4 py-3 rounded-2xl text-left font-body text-base font-semibold hover:bg-aurum-surface-raised disabled:opacity-50 ${it.danger ? "text-aurum-danger" : "text-aurum-text"}`}
            >
              <span>{it.label}</span>
              <Count n={it.count} active={false} />
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}
