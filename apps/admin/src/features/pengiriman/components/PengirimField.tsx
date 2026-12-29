import { ChoiceChips, fieldInputClass } from "@deera/shared/components/aurum";
import { PENGIRIM_MODES, type PengirimMode } from "../utils";

export default function PengirimField({
  mode,
  onMode,
  manual,
  onManual,
}: {
  mode: PengirimMode;
  onMode: (mode: PengirimMode) => void;
  manual: string;
  onManual: (value: string) => void;
}) {
  return (
    <div>
      <ChoiceChips
        label="Pengirim"
        options={PENGIRIM_MODES.map((m) => ({ value: m, label: m === "MANUAL" ? "Manual" : m }))}
        value={[mode]}
        onToggle={onMode}
      />
      {mode === "MANUAL" ? (
        <input
          type="text"
          aria-label="Nama pengirim"
          value={manual}
          onChange={(e) => onManual(e.target.value.toUpperCase())}
          className={`${fieldInputClass} mt-2`}
          placeholder="Nama yang mengirim barang"
          required
        />
      ) : (
        <p className="mt-2 font-body text-sm text-aurum-text-muted">
          Logo {mode} akan dipakai di surat jalan.
        </p>
      )}
    </div>
  );
}
