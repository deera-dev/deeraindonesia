import { Info } from "lucide-react";
import { type ReactNode, useState } from "react";

export default function InfoTip({ title, children }: { title: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="text-sm text-aurum-text-muted">
      <div className="flex items-center gap-1">
        <span className="min-w-0">{title}</span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Penjelasan"
          className="shrink-0 w-11 h-11 -my-3 flex items-center justify-center text-aurum-text-muted hover:text-aurum-accent"
        >
          <Info size={16} aria-hidden="true" />
        </button>
      </div>
      {open && <p className="mt-1 text-xs">{children}</p>}
    </div>
  );
}
