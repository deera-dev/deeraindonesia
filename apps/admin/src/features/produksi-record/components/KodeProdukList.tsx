import { NumberField } from "@deera/shared/components/aurum";
import { buildKode, type DraftEntry, fmtRp, inputCls, labelCls } from "../utils";

interface KodeProdukListProps {
  entries: DraftEntry[];
  canRemove: boolean;
  onKodeAngkaChange: (idx: number, value: string) => void;
  onUpahJahitChange?: (idx: number, value: string) => void;
  onRemove: (idx: number) => void;
}

export default function KodeProdukList({
  entries,
  canRemove,
  onKodeAngkaChange,
  onUpahJahitChange,
  onRemove,
}: KodeProdukListProps) {
  return (
    <div className="space-y-3">
      {entries.map((entry, idx) => {
        const entryKode = buildKode(entry.kodeAngka, entry.kodeBahan);
        return (
          <div
            key={entry._key}
            className="border border-transparent bg-aurum-surface-raised p-3 space-y-2"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm text-aurum-text-muted shrink-0">D -</span>
              <input
                type="text"
                placeholder="07"
                className={`${inputCls} flex-1`}
                value={entry.kodeAngka}
                onChange={(e) => onKodeAngkaChange(idx, e.target.value)}
              />
              <span className="text-sm text-aurum-text-muted shrink-0">-</span>
              <span className="flex-1 px-3 py-2.5 text-sm text-aurum-text-muted bg-aurum-bg border border-aurum-border truncate">
                {entry.kodeBahan || "—"}
              </span>
              {canRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(idx)}
                  className="text-aurum-danger hover:text-aurum-danger text-lg leading-none shrink-0"
                >
                  ×
                </button>
              )}
            </div>

            {!entry.kodeBahan && (
              <p className="text-[10px] text-aurum-warning">
                Isi &ldquo;Kode Bahan&rdquo; di bagian Detail Produk di atas dulu.
              </p>
            )}

            {entryKode && (
              <p className="text-xs text-aurum-text-muted">
                Kode: <span className="font-semibold text-aurum-accent">{entryKode}</span>
                {entry.loadingTpl && <span className="ml-2">Mengecek HPP...</span>}
                {!entry.loadingTpl && entry.template && (
                  <span className="ml-2 text-aurum-success">
                    ✓ HPP ({fmtRp(entry.template.total_hpp)}/baju)
                  </span>
                )}
                {!entry.loadingTpl && entry.template === false && (
                  <span className="ml-2 text-aurum-warning">⚠ Belum ada Template HPP</span>
                )}
              </p>
            )}

            {onUpahJahitChange && (
              <div>
                <label className={labelCls}>Upah Jahit</label>
                <NumberField
                  kind="money"
                  min={0}
                  aria-label="Upah jahit produk"
                  className={inputCls}
                  placeholder="Cth: 25000"
                  value={entry.upahJahit ?? ""}
                  onChange={(v) => onUpahJahitChange(idx, v)}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
