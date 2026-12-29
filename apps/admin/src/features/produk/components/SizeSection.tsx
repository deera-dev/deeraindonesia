import {
  ChoiceChips,
  fieldInputClass,
  fieldLabelClass,
  NumberField,
} from "@deera/shared/components/aurum";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";

export interface SizeSectionProps {
  activeSet: Set<string>;
  hargaMap: Record<string, string>;
  onToggle: (size: string) => void;
  onHarga: (size: string, value: string) => void;
  saving: boolean;
}

type Preset = { size: string; ld: number; pb: number };

export default function SizeSection({
  activeSet,
  hargaMap,
  onToggle,
  onHarga,
  saving,
}: SizeSectionProps) {
  const active = (SIZE_PRESETS as Preset[]).filter((p) => activeSet.has(p.size));
  return (
    <div>
      <ChoiceChips
        label="Ukuran"
        options={(SIZE_PRESETS as Preset[]).map((p) => ({
          value: p.size,
          label: p.size,
          disabled: saving,
        }))}
        value={[...activeSet]}
        onToggle={onToggle}
      />
      {active.length > 0 && (
        <div className="mt-4 space-y-2">
          <span className={fieldLabelClass}>Harga jual</span>
          {active.map((p) => (
            <div key={p.size} className="flex items-center gap-3 font-body">
              <span className="flex-1 min-w-0">
                <span className="block text-base font-extrabold text-aurum-text">{p.size}</span>
                <span className="block text-sm text-aurum-text-muted">
                  LD {p.ld} · PB {p.pb} cm
                </span>
              </span>
              <span className="text-sm font-semibold text-aurum-text-muted">Rp</span>
              <NumberField
                kind="money"
                aria-label={`Harga ${p.size}`}
                value={hargaMap[p.size] ?? ""}
                onChange={(v) => onHarga(p.size, v)}
                disabled={saving}
                placeholder="230000"
                className={`${fieldInputClass} !w-36 text-right`}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
