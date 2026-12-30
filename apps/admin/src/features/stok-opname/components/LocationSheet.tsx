import { Modal } from "@deera/shared/components/aurum";
import { LOC_TABS } from "../utils";

export function LocationList({
  value,
  totals,
  onPick,
  inRow,
}: {
  value: string | null;
  totals: Record<string, number>;
  onPick: (loc: string) => void;
  /** On a wide page the locations stand side by side. */
  inRow?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="Lokasi"
      className={`space-y-2 ${inRow ? "lg:space-y-0 lg:grid lg:grid-cols-5 lg:gap-3" : ""}`}
    >
      {LOC_TABS.map((l) => (
        <button
          key={l.key}
          type="button"
          aria-pressed={l.key === value}
          onClick={() => onPick(l.key)}
          className={`w-full min-h-14 px-4 rounded-[22px] flex items-center justify-between gap-3 font-body text-base font-extrabold ${
            l.key === value
              ? "bg-aurum-accent text-aurum-on-accent"
              : "bg-aurum-surface-raised text-aurum-text"
          } ${inRow ? "lg:min-h-24 lg:flex-col lg:items-start lg:justify-center lg:gap-1" : ""}`}
        >
          {l.label}{" "}
          <span className="text-sm font-semibold tabular-nums">
            {(totals[l.key] ?? 0).toLocaleString("id-ID")} pcs
          </span>
        </button>
      ))}
    </div>
  );
}

export default function LocationSheet({
  onClose,
  ...list
}: Parameters<typeof LocationList>[0] & { onClose: () => void }) {
  return (
    <Modal open compact closeOnBack title="Hitung di mana?" onClose={onClose}>
      <LocationList {...list} />
    </Modal>
  );
}
