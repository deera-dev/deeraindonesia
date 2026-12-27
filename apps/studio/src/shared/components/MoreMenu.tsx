import { Button, Modal } from "@deera/shared/components/aurum";
import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { cn } from "../lib/utils";

export type MoreMenuItem = { label: string; onSelect: () => void; danger?: boolean };

export function MoreMenu({
  items,
  label = "Aksi lain",
  title = "Pilihan",
}: {
  items: MoreMenuItem[];
  label?: string;
  title?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen(true)}
        className="flex-shrink-0"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </Button>
      <Modal open={open} title={title} onClose={() => setOpen(false)}>
        <div role="menu" aria-label={title} className="flex flex-col gap-1 px-3 pb-4">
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
                "flex min-h-12 items-center rounded-[var(--radius-sm)] px-4 text-left text-base font-semibold hover:bg-aurum-bg",
                item.danger ? "text-aurum-danger" : "text-aurum-text",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}
