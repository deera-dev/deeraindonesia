import { useState } from "react";
import { Button } from "./Button";
import { Chevron } from "./Chips";
import { Modal } from "./Modal";

export interface MultiSelectFieldProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  values: T[];
  onChange: (values: T[]) => void;
  placeholder?: string;
}

export function MultiSelectField<T extends string>({
  label,
  options,
  values,
  onChange,
  placeholder = "Pilih",
}: MultiSelectFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const chosen = options.filter((o) => values.includes(o.value)).map((o) => o.label);
  const toggle = (v: T) =>
    onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${label}: ${chosen.length ? chosen.join(", ") : placeholder}`}
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-between gap-2 min-h-11 px-4 rounded-full border border-aurum-border bg-aurum-surface font-body text-sm font-semibold text-aurum-text hover:border-aurum-border-strong"
      >
        <span className={`truncate ${chosen.length ? "" : "text-aurum-text-muted"}`}>
          {chosen.length ? chosen.join(", ") : placeholder}
        </span>
        <Chevron />
      </button>
      <Modal
        open={open}
        title={label}
        onClose={() => setOpen(false)}
        footer={
          <Button className="w-full" onClick={() => setOpen(false)}>
            Selesai
          </Button>
        }
      >
        <div className="flex flex-col gap-1 px-3 pb-2">
          {options.map((o) => {
            const on = values.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(o.value)}
                className={`flex items-center justify-between gap-3 min-h-12 px-4 py-3 rounded-2xl text-left font-body text-base font-semibold text-aurum-text ${
                  on ? "bg-aurum-accent-soft" : "hover:bg-aurum-surface-raised"
                }`}
              >
                <span>{o.label}</span>
                <span
                  aria-hidden="true"
                  className={`w-6 h-6 flex-none rounded-lg border-2 flex items-center justify-center ${
                    on
                      ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                      : "border-aurum-border-strong"
                  }`}
                >
                  {on && (
                    <svg
                      viewBox="0 0 24 24"
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    >
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </Modal>
    </>
  );
}
