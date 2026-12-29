import { Button } from "@deera/shared/components/aurum";
import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { cn } from "../lib/utils";
import { ActionSheet, type ActionSheetItem } from "./ActionSheet";

export type MoreMenuItem = ActionSheetItem;

export function MoreMenu({
  items,
  label = "Aksi lain",
  title = "Pilihan",
  className,
}: {
  items: MoreMenuItem[];
  label?: string;
  title?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen(true)}
        className={cn("!h-11 !w-11 flex-shrink-0 !p-0", className)}
      >
        <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
      </Button>
      <ActionSheet open={open} title={title} items={items} onClose={() => setOpen(false)} />
    </>
  );
}
