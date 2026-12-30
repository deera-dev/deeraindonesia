import { fieldInputClass, NumberField } from "@deera/shared/components/aurum";
import { X } from "lucide-react";
import type { DiskonMode } from "../schema";
import { diskonQuick } from "../suggest";

const MODES: { value: DiskonMode; label: string; name: string }[] = [
  { value: "rp", label: "Rp", name: "Diskon rupiah" },
  { value: "persen", label: "%", name: "Diskon persen" },
];

export default function DiskonInput({
  diskonInput,
  diskonMode,
  total,
  onInputChange,
  onModeChange,
  onRemove,
}: {
  diskonInput: string;
  diskonMode: DiskonMode;
  /** What the buyer pays without a discount. */
  total: number;
  onInputChange: (value: string) => void;
  onModeChange: (mode: DiskonMode) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <div role="group" aria-label="Jenis diskon" className="shrink-0 flex">
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            aria-pressed={diskonMode === m.value}
            aria-label={m.name}
            onClick={() => onModeChange(m.value)}
            className={`w-11 h-11 rounded-full font-body text-sm font-bold ${
              diskonMode === m.value
                ? "bg-aurum-accent text-aurum-on-accent"
                : "text-aurum-text-muted hover:text-aurum-text"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <NumberField
        kind={diskonMode === "rp" ? "money" : "integer"}
        aria-label={diskonMode === "rp" ? "Jumlah diskon" : "Persentase diskon"}
        value={diskonInput}
        onChange={onInputChange}
        quick={diskonMode === "rp" ? diskonQuick(total) : undefined}
        placeholder={diskonMode === "rp" ? "Jumlah diskon" : "Persentase"}
        className={`${fieldInputClass} !bg-aurum-surface flex-1 min-w-0 text-right font-bold tabular-nums`}
      />
      <button
        type="button"
        onClick={onRemove}
        aria-label="Hapus diskon"
        className="shrink-0 w-11 h-11 flex items-center justify-center rounded-full text-aurum-text-muted hover:text-aurum-danger"
      >
        <X size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
