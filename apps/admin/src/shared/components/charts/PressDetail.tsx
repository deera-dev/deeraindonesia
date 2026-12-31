import type { ReactNode } from "react";

export interface DetailFact {
  label: string;
  value: ReactNode;
}

const ARROW = { back: "M10 3L5 8l5 5", next: "M6 3l5 5-5 5", close: "M3 3l10 10M13 3L3 13" };

function IconButton({
  name,
  icon,
  onClick,
  disabled,
}: {
  name: string;
  icon: keyof typeof ARROW;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={name}
      onClick={onClick}
      disabled={disabled}
      className="w-11 h-11 flex items-center justify-center rounded-full disabled:opacity-30"
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path
          d={ARROW[icon]}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/**
 * What a pressed bar stands for. Before a press it is one line that says it can be pressed, and
 * that line opens the newest bar, so the details don't need a steady thumb.
 */
export default function PressDetail({
  keys,
  selected,
  onSelect,
  hint,
  title,
  change,
  facts,
  note,
  look = "card",
}: {
  keys: string[];
  selected: string | null;
  onSelect: (key: string | null) => void;
  hint: string;
  title?: ReactNode;
  change?: string | null;
  facts?: DetailFact[];
  note?: ReactNode;
  look?: "card" | "tile" | "dark";
}) {
  const index = selected === null ? -1 : keys.indexOf(selected);
  const box = {
    card: "bg-aurum-surface-raised text-aurum-text",
    tile: "bg-white/70 text-aurum-on-tile",
    dark: "bg-white/10 text-white",
  }[look];

  if (index < 0) {
    return (
      <button
        type="button"
        onClick={() => onSelect(keys.at(-1) ?? null)}
        className="mt-1 flex min-h-11 items-center text-left text-sm font-bold underline underline-offset-4"
      >
        {hint}
      </button>
    );
  }
  return (
    <div aria-live="polite" className={`mt-2 rounded-[18px] pl-4 pr-1 pb-3 ${box}`}>
      <div className="flex items-center">
        <p className="flex-1 min-w-0 text-base font-extrabold leading-tight">
          {title}
          {change && <span className="ml-2 text-sm font-bold">{change}</span>}
        </p>
        <IconButton
          name="Sebelumnya"
          icon="back"
          disabled={index === 0}
          onClick={() => onSelect(keys[index - 1]!)}
        />
        <IconButton
          name="Berikutnya"
          icon="next"
          disabled={index === keys.length - 1}
          onClick={() => onSelect(keys[index + 1]!)}
        />
        <IconButton name="Tutup rincian" icon="close" onClick={() => onSelect(null)} />
      </div>
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-2 pr-3">
        {facts?.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-sm font-semibold">{f.label}</dt>
            <dd className="text-lg font-extrabold leading-tight tabular-nums break-words">
              {f.value}
            </dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-2 pr-3 text-sm">{note}</p>}
    </div>
  );
}
