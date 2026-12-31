import { useEffect, useRef } from "react";

export interface Column {
  key: string;
  /** Under the bar: "7" or "Sen". */
  tick: string;
  /** Second line, shown only where it changes: "Des". */
  under?: string;
  /** What the bar says when read aloud, e.g. "7–13 Des, laku 86 jt". */
  title: string;
  total: number;
  /** The share of the total that is profit. Negative is a loss and hangs below the line. */
  part?: number;
  /** The number above the bar. */
  text: string;
  /** Not a finished period: an estimate, or a week that is still running. */
  isOpen?: boolean;
}

/** Characters that fit above the bars on a phone. */
const ROOM_FOR_LABELS = 48;
const SCROLL_FROM = 24;
const MIN_BAND = 10;
const TICKS_SHOWN = 6;

function Block({ from, to, className }: { from: number; to: number; className: string }) {
  if (to - from <= 0) return null;
  return (
    <span
      className={`absolute left-1/2 -translate-x-1/2 w-[84%] max-w-[52px] rounded-[min(10px,40%)] ${className}`}
      style={{ bottom: `${from}%`, height: `calc(${to - from}% - 2px)`, minHeight: 2 }}
    />
  );
}

/**
 * Rounded columns with the profit inside the sales. Every column is a button, so a thumb and a
 * keyboard reach the same details.
 */
export default function Columns({
  rows,
  label,
  height = 200,
  onTile = false,
  selected = null,
  onSelect,
}: {
  rows: Column[];
  /** Says what the chart shows, for screen readers. */
  label: string;
  height?: number;
  /** On a coloured tile the inks stay the same in dark mode. */
  onTile?: boolean;
  selected?: string | null;
  onSelect?: (key: string | null) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const count = rows.length;
  const isLong = count > SCROLL_FROM;
  useEffect(() => {
    const el = scroller.current;
    if (el && count > SCROLL_FROM) el.scrollLeft = el.scrollWidth;
  }, [count]);

  const top = Math.max(1, ...rows.map((r) => r.total));
  const bottom = Math.min(0, ...rows.map((r) => Math.min(r.total, r.part ?? 0)));
  const at = (value: number) => ((value - bottom) / (top - bottom)) * 100;
  const zero = at(0);
  const best = rows.reduce((a, r) => (r.total > a.total ? r : a), rows[0]!);
  const hasRoom = rows.length * Math.max(...rows.map((r) => r.text.length)) <= ROOM_FOR_LABELS;
  const every = rows.length <= 13 ? 1 : Math.ceil(rows.length / TICKS_SHOWN);
  const hasPart = rows.some((r) => r.part !== undefined);

  const ink = onTile ? "text-aurum-on-tile" : "text-aurum-text";
  const quiet = onTile ? "text-aurum-on-tile" : "text-aurum-text-muted";
  const whole = onTile ? "bg-white" : hasPart ? "bg-aurum-border-strong" : "bg-aurum-text";
  const profit = onTile ? "bg-aurum-on-tile" : "bg-aurum-text";
  const open = onTile
    ? "bg-white/35 border-[1.5px] border-dashed border-aurum-on-tile"
    : "bg-aurum-lime border-[1.5px] border-dashed border-aurum-text";

  return (
    <div ref={scroller} className={isLong ? "overflow-x-auto" : ""}>
      <div
        role="group"
        aria-label={label}
        className="grid grid-flow-col auto-cols-fr"
        style={isLong ? { minWidth: rows.length * MIN_BAND } : undefined}
      >
        {rows.map((r, i) => {
          const isSelected = r.key === selected;
          const isFaded = selected !== null && !isSelected;
          const hasTick = (rows.length - 1 - i) % every === 0;
          const isNamed = hasRoom || isSelected || (r === best && !selected);
          const before = rows[i - every]?.under;
          const gain = Math.min(Math.max(0, r.part ?? 0), Math.max(0, r.total));
          const split = at(gain);
          return (
            <button
              key={r.key}
              type="button"
              aria-pressed={isSelected}
              aria-label={r.title}
              disabled={!onSelect}
              onClick={() => onSelect?.(isSelected ? null : r.key)}
              className={`min-w-0 flex flex-col items-center rounded-lg ${ink}`}
            >
              <span
                className={`relative block w-full transition-opacity ${isFaded ? "opacity-45" : ""}`}
                style={{ height, marginTop: 22 }}
              >
                {isNamed && (
                  <span
                    className="absolute inset-x-[-20px] text-center text-[13px] leading-5 font-extrabold tabular-nums"
                    style={{ bottom: `${at(Math.max(0, r.total))}%` }}
                  >
                    {r.text}
                  </span>
                )}
                <Block from={split} to={at(r.total)} className={r.isOpen ? open : whole} />
                <Block
                  from={zero}
                  to={split}
                  className={r.isOpen ? `${profit} opacity-55` : profit}
                />
                <Block
                  from={at(Math.min(0, r.part ?? 0, r.total))}
                  to={zero}
                  className="bg-aurum-danger"
                />
              </span>
              <span
                className={`h-8 pt-1.5 text-xs leading-[1.1] text-center ${isSelected ? "font-extrabold" : `font-semibold ${quiet}`}`}
              >
                {hasTick && r.tick}
                {hasTick && r.under && r.under !== before && (
                  <span className="block font-medium">{r.under}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
