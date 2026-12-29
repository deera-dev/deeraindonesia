import { Modal } from "@deera/shared/components/aurum";
import type { ReactNode } from "react";
import { cn } from "../lib/utils";

export type ActionSheetItem = { label: string; onSelect: () => void; danger?: boolean };

export function ActionSheet({
  open,
  title,
  subtitle,
  items,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  subtitle?: ReactNode;
  items: ActionSheetItem[];
  children?: ReactNode;
  onClose: () => void;
}) {
  return (
    <Modal open={open} compact title={title} subtitle={subtitle} onClose={onClose}>
      {children}
      <div role="menu" aria-label={title} className="flex flex-col gap-1 pb-2">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              item.onSelect();
            }}
            className={cn(
              "flex min-h-12 items-center rounded-2xl px-4 text-left text-base font-semibold hover:bg-aurum-surface-raised",
              item.danger ? "text-aurum-danger" : "text-aurum-text",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
    </Modal>
  );
}
