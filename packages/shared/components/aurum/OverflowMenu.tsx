import { useState } from "react";

export interface OverflowMenuItem {
  key: string;
  label: string;
  onClick: () => void;
  destructive?: boolean;
}

export interface OverflowMenuProps {
  items: OverflowMenuItem[];
  label?: string;
}

export function OverflowMenu({ items, label = "Menu lainnya" }: OverflowMenuProps) {
  const [open, setOpen] = useState(false);
  if (items.length === 0) return null;

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-text hover:bg-aurum-surface-raised transition"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="12" cy="19" r="1.8" />
        </svg>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
          />
          <div
            role="menu"
            className="absolute right-0 top-full mt-1 z-50 w-max min-w-[180px] max-w-[calc(100vw-2rem)] rounded-2xl bg-aurum-surface shadow-lg py-1.5"
          >
            {items.map((item) => (
              <button
                key={item.key}
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                  item.onClick();
                }}
                className={`w-full min-h-11 text-left px-4 py-2.5 font-body text-[15px] font-semibold transition ${
                  item.destructive
                    ? "text-aurum-danger hover:bg-aurum-danger-soft"
                    : "text-aurum-text hover:bg-aurum-surface-raised"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
