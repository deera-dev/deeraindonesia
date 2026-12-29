import { NumberField } from "@deera/shared/components/aurum";
import { formatHarga, SIZE_PRESETS } from "@deera/shared/lib/constants";

export interface SizeSectionProps {
  activeSet: Set<string>;
  hargaMap: Record<string, string>;
  onToggle: (size: string) => void;
  onHarga: (size: string, value: string) => void;
  saving: boolean;
}

export default function SizeSection({
  activeSet,
  hargaMap,
  onToggle,
  onHarga,
  saving,
}: SizeSectionProps) {
  return (
    <div className="mb-8">
      <label className="block font-body text-sm text-aurum-text mb-4">
        Ukuran Tersedia &amp; Harga Jual
      </label>
      <div className="space-y-3">
        {SIZE_PRESETS.map((preset: { size: string; ld: number; pb: number }) => {
          const isActive = activeSet.has(preset.size);
          return (
            <div
              key={preset.size}
              onClick={() => !saving && onToggle(preset.size)}
              className={`flex items-center gap-3 p-4 border-2 cursor-pointer transition ${isActive ? "border-aurum-accent bg-aurum-accent-soft" : "border-aurum-border bg-aurum-surface hover:border-aurum-accent/40"}`}
            >
              <div
                className={`w-6 h-6 flex-shrink-0 border-2 flex items-center justify-center transition ${isActive ? "border-aurum-accent bg-aurum-accent" : "border-aurum-text-muted/70"}`}
              >
                {isActive && <span className="text-white text-sm font-bold leading-none">✓</span>}
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={`font-body text-base font-medium ${isActive ? "text-aurum-text" : "text-aurum-text-muted"}`}
                >
                  {preset.size}
                </p>
                <p className="font-body text-sm text-aurum-text-muted">
                  LD {preset.ld} · PB {preset.pb} cm
                </p>
              </div>
              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <span className="font-body text-sm text-aurum-text-muted">Rp</span>
                <NumberField
                  kind="money"
                  value={hargaMap[preset.size] ?? ""}
                  onChange={(v) => onHarga(preset.size, v)}
                  disabled={!isActive || saving}
                  placeholder="230000"
                  className={`w-28 border-2 px-3 py-2 font-body text-base text-right focus:outline-none transition ${isActive ? "border-aurum-border text-aurum-text focus:border-aurum-accent bg-aurum-surface" : "border-aurum-border text-aurum-text-muted/70 cursor-not-allowed bg-aurum-bg"}`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {activeSet.size > 0 && (
        <div className="mt-4 p-4 border-2 border-aurum-accent bg-aurum-accent-soft">
          <p className="font-body text-xs text-aurum-text-muted mb-2">Preview WA:</p>
          {SIZE_PRESETS.filter((p: { size: string }) => activeSet.has(p.size)).map(
            (p: { size: string; ld: number; pb: number }) => (
              <p key={p.size} className="font-body text-sm text-aurum-text">
                {p.size} (LD {p.ld} | PB {p.pb}) → Rp {formatHarga(hargaMap[p.size]) || "—"}
              </p>
            ),
          )}
        </div>
      )}
    </div>
  );
}
