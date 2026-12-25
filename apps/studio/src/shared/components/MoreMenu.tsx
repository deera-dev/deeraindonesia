import { Button } from "@deera/shared/components/aurum";
import { MoreHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "../lib/utils";

export type MoreMenuItem = { label: string; onSelect: () => void; danger?: boolean };

export function MoreMenu({
  items,
  label = "Aksi lain",
}: {
  items: MoreMenuItem[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div
            role="menu"
            className="absolute right-0 z-40 mt-2 w-48 rounded-[var(--radius-md)] border border-aurum-border bg-aurum-surface p-1 shadow-[var(--shadow-md)]"
          >
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                className={cn(
                  "w-full rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm hover:bg-aurum-surface-raised",
                  item.danger ? "text-aurum-danger" : "text-aurum-text",
                )}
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
