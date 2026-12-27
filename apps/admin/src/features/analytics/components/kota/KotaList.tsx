import type { KotaSpot } from "./spots";

const TONE: Record<KotaSpot["tone"], string> = {
  lime: "bg-aurum-lime",
  sky: "bg-aurum-sky",
  peach: "bg-aurum-peach",
  lilac: "bg-aurum-lilac",
};

export default function KotaList({
  spots,
  selected,
  onSelect,
}: {
  spots: KotaSpot[];
  selected: string | null;
  onSelect: (key: string) => void;
}) {
  return (
    <div className="h-full overflow-y-auto p-3 flex flex-col gap-2">
      {spots.map((s) => (
        <button
          key={s.key}
          type="button"
          aria-pressed={s.key === selected}
          onClick={() => onSelect(s.key)}
          className={`flex items-center gap-3 w-full text-left rounded-[16px] px-3 min-h-12 py-2 bg-aurum-surface-raised text-aurum-text ${
            s.key === selected ? "ring-2 ring-aurum-accent" : ""
          }`}
        >
          <span className={`flex-shrink-0 w-3 h-3 rounded ${TONE[s.tone]}`} />
          <span className="flex-1 min-w-0 text-sm font-bold break-words">{s.name}</span>
          <span className="flex-shrink-0 text-sm font-semibold tabular-nums">{s.value}</span>
        </button>
      ))}
    </div>
  );
}
