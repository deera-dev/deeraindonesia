import type { ReactNode } from "react";

export interface FigureProps {
  label: ReactNode;
  value: ReactNode;
  /** One short comparison, e.g. "naik 12% dari minggu lalu". */
  note?: ReactNode;
  tone?: "default" | "success" | "warning" | "danger";
  highlight?: boolean;
  onOpen?: () => void;
}

const NOTE_TONE = {
  default: "text-aurum-text-muted",
  success: "text-aurum-success",
  warning: "text-aurum-warning",
  danger: "text-aurum-danger",
};

/** One big number with its label. Keep to two per screen. */
export function Figure({ label, value, note, tone = "default", highlight, onOpen }: FigureProps) {
  const box = `block w-full min-w-0 p-4 rounded-[22px] text-left font-body ${
    highlight ? "bg-aurum-lime text-aurum-on-tile" : "bg-aurum-surface text-aurum-text"
  }`;
  const body = (
    <>
      <span
        className={`block text-sm font-bold ${highlight ? "text-aurum-on-tile" : "text-aurum-text-muted"}`}
      >
        {label}
      </span>
      <span className="block text-[26px] font-extrabold leading-tight tracking-tight tabular-nums break-words">
        {value}
      </span>
      {note && (
        <span
          className={`block text-sm font-semibold ${highlight ? "text-aurum-on-tile" : NOTE_TONE[tone]}`}
        >
          {note}
        </span>
      )}
    </>
  );
  return onOpen ? (
    <button type="button" onClick={onOpen} className={box}>
      {body}
    </button>
  ) : (
    <div className={box}>{body}</div>
  );
}
