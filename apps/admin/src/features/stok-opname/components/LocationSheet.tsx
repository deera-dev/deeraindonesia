import { Modal } from "@deera/shared/components/aurum";
import { LOC_TABS } from "../utils";

export function LocationList({
  value,
  totals,
  onPick,
}: {
  value: string | null;
  totals: Record<string, number>;
  onPick: (loc: string) => void;
}) {
  return (
    <div role="group" aria-label="Lokasi" className="space-y-2">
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
          }`}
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
