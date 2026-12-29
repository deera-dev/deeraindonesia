import { useId, useState } from "react";
import { fmtTanggalPendek, inputCls, labelCls, linkCls, localDateStr } from "../lib/format";

interface TanggalFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** One line that says the date. The date input only shows after a tap. */
export default function TanggalField({ label, value, onChange }: TanggalFieldProps) {
  const [open, setOpen] = useState(!value);
  const id = useId();

  if (!open) {
    return (
      <div className="flex items-center justify-between gap-3 min-h-11">
        <span className="font-body text-sm font-semibold text-aurum-text-muted">
          {label}: {value === localDateStr() ? "hari ini" : fmtTanggalPendek(value)}
        </span>
        <button
          type="button"
          aria-label={`Ganti ${label.toLowerCase()}`}
          onClick={() => setOpen(true)}
          className={`${linkCls} min-h-11 px-1`}
        >
          Ganti
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className={inputCls}
      />
    </div>
  );
}
