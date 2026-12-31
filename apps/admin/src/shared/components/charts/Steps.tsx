export interface Step {
  key: string;
  tick: string;
  under?: string;
  title: string;
  from: number;
  to: number;
}

const TICKS_SHOWN = 7;

/** A balance as steps: every block starts where the one before it ended. */
export default function Steps({
  rows,
  label,
  height = 200,
  selected = null,
  onSelect,
}: {
  rows: Step[];
  label: string;
  height?: number;
  selected?: string | null;
  onSelect: (key: string | null) => void;
}) {
  const ends = rows.flatMap((r) => [r.from, r.to]);
  const low = Math.min(0, ...ends);
  const span = Math.max(1, Math.max(0, ...ends) - low);
  const at = (value: number) => ((value - low) / span) * 100;
  const every = Math.ceil(rows.length / TICKS_SHOWN);

  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 border-t-[1.5px] border-dashed border-white/70"
        style={{ top: height - (at(0) / 100) * height }}
      />
      <div role="group" aria-label={label} className="grid grid-flow-col auto-cols-fr">
        {rows.map((r, i) => {
          const isSelected = r.key === selected;
          const hasTick = (rows.length - 1 - i) % every === 0;
          const bottom = at(Math.min(r.from, r.to));
          return (
            <button
              key={r.key}
              type="button"
              aria-pressed={isSelected}
              aria-label={r.title}
              onClick={() => onSelect(isSelected ? null : r.key)}
              className="relative min-w-0 flex flex-col items-center text-white"
            >
              <span
                className={`relative block w-full transition-opacity ${selected !== null && !isSelected ? "opacity-45" : ""}`}
                style={{ height }}
              >
                <span
                  className={`absolute left-1/2 -translate-x-1/2 w-[86%] max-w-[34px] rounded-[min(6px,40%)] ${r.to >= r.from ? "bg-aurum-lime" : "bg-aurum-peach"}`}
                  style={{
                    bottom: `${bottom}%`,
                    height: `${(Math.abs(r.to - r.from) / span) * 100}%`,
                    minHeight: 3,
                  }}
                />
              </span>
              <span
                className={`h-8 pt-1.5 text-xs leading-[1.1] text-center ${isSelected ? "font-extrabold" : "font-semibold"}`}
              >
                {hasTick && r.tick}
                {hasTick && r.under && r.under !== rows[i - every]?.under && (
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
