import { Info } from "lucide-react";
import { useId, useState } from "react";

export function InfoTip({
  label = "Penjelasan",
  children,
}: {
  label?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="-m-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-aurum-text-muted hover:text-aurum-text"
      >
        <Info className="h-4 w-4" />
      </button>
      {open && (
        <span id={id} role="note" className="mt-1 block max-w-sm text-xs text-aurum-text-muted">
          {children}
        </span>
      )}
    </span>
  );
}
