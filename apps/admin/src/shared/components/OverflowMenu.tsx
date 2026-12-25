import { useState } from "react";

export interface OverflowMenuItem {
  key: string;
  label: string;
  onClick: () => void;
  destructive?: boolean;
}

export default function OverflowMenu({
  items,
  label = "Menu lainnya",
}: {
  items: OverflowMenuItem[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);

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
        className="w-9 h-9 flex items-center justify-center border border-aurum-border text-aurum-text-muted hover:text-aurum-text hover:border-aurum-accent transition"
      >
        ⋮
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
            className="absolute right-0 top-full mt-1 z-50 min-w-[140px] bg-aurum-surface border border-aurum-border shadow-lg py-1"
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
                className={`w-full text-left px-4 py-3 text-sm font-body transition ${
                  item.destructive
                    ? "text-aurum-danger hover:bg-aurum-danger-soft"
                    : "text-aurum-text hover:bg-aurum-surface-raised hover:text-aurum-accent"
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
