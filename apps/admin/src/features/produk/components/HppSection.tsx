import { fieldInputClass, fieldLabelClass, NumberField } from "@deera/shared/components/aurum";
import { formatHarga, SIZE_PRESETS } from "@deera/shared/lib/constants";

export interface HppSectionProps {
  hpp: string;
  onHpp: (value: string) => void;
  activeSet: Set<string>;
  hargaMap: Record<string, string>;
  saving: boolean;
}

export default function HppSection({ hpp, onHpp, activeSet, hargaMap, saving }: HppSectionProps) {
  return (
    <div className="font-body">
      <span className={fieldLabelClass}>HPP, harga pokok per produk</span>
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold text-aurum-text-muted">Rp</span>
        <NumberField
          kind="money"
          value={hpp}
          onChange={onHpp}
          disabled={saving}
          placeholder="150000"
          aria-label="HPP"
          className={`${fieldInputClass} text-right`}
        />
      </div>
      {hpp && activeSet.size > 0 && (
        <div className="mt-3 space-y-1">
          {SIZE_PRESETS.filter((p: { size: string }) => activeSet.has(p.size)).map(
            (p: { size: string }) => {
              const jual = Number.parseInt(hargaMap[p.size] ?? "0", 10) || 0;
              const hppVal = Number.parseInt(hpp, 10) || 0;
              if (!jual || !hppVal) return null;
              const margin = Math.round(((jual - hppVal) / jual) * 100);
              return (
                <p key={p.size} className="text-sm text-aurum-text-muted">
                  {p.size}: margin <span className="text-aurum-text font-medium">{margin}%</span>{" "}
                  (untung Rp {formatHarga(jual - hppVal)})
                </p>
              );
            },
          )}
        </div>
      )}
    </div>
  );
}
