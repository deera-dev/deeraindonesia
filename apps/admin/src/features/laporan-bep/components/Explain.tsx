import { type ReactNode, useId, useState } from "react";

export default function Explain({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="font-body text-sm">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="min-h-11 font-bold text-aurum-text-muted underline underline-offset-4"
      >
        {open ? "Tutup penjelasan" : "Dari mana angkanya?"}
      </button>
      {open && (
        <p id={id} className="pb-1 leading-relaxed text-aurum-text-muted">
          {children}
        </p>
      )}
    </div>
  );
}
