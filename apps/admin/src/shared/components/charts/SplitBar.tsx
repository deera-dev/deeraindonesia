import type { ReactNode } from "react";
import { Swatch, type SwatchColor } from "./Legend";

const FILL: Partial<Record<SwatchColor, string>> = {
  lime: "bg-aurum-lime",
  sky: "bg-aurum-sky",
  peach: "bg-aurum-peach",
  lilac: "bg-aurum-lilac",
  strong: "bg-aurum-text",
  quiet: "bg-aurum-border-strong",
  bad: "bg-aurum-danger",
};

export interface SplitPart {
  color: SwatchColor;
  label: string;
  size: number;
  value: ReactNode;
  sub?: ReactNode;
}

/** One whole and what it is made of, with every part named and counted under it. */
export default function SplitBar({
  parts,
  columns = "grid-cols-2 sm:grid-cols-3",
}: {
  parts: SplitPart[];
  columns?: string;
}) {
  const total = parts.reduce((s, p) => s + Math.max(0, p.size), 0);
  return (
    <div className="rounded-[22px] bg-aurum-surface p-4 font-body text-aurum-text">
      {total > 0 && (
        <div aria-hidden="true" className="flex gap-[3px] h-9 mb-4">
          {parts
            .filter((p) => p.size > 0)
            .map((p) => (
              <span
                key={p.label}
                className={`block h-full rounded-[10px] ${FILL[p.color]}`}
                style={{ width: `${(p.size / total) * 100}%`, minWidth: 6 }}
              />
            ))}
        </div>
      )}
      <div className={`grid gap-x-3 gap-y-3 ${columns}`}>
        {parts.map((p) => (
          <div key={p.label} className="min-w-0">
            <div className="flex items-start gap-1.5">
              <span className="pt-[3px]">
                <Swatch color={p.color} />
              </span>
              <p className="text-sm font-semibold leading-tight text-aurum-text-muted">{p.label}</p>
            </div>
            <p className="mt-0.5 text-lg font-extrabold leading-tight tabular-nums break-words">
              {p.value}
            </p>
            {p.sub && <p className="text-sm text-aurum-text-muted">{p.sub}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
