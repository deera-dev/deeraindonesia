import type { Ranked } from "@deera/shared/lib/geocode";
import { fmtJarak } from "../hooks";
import type { Toko } from "../schema";

export default function PetaTerdekat({
  items,
  mode,
  total,
  selected,
  onToggle,
  onSelectAll,
  onFocus,
  onClose,
}: {
  items: Ranked<Toko>[];
  mode: "rencana" | "semua" | null;
  total: number;
  selected: ReadonlyMap<string, Toko>;
  onToggle: (t: Toko) => void;
  onSelectAll: () => void;
  onFocus: (t: Toko) => void;
  onClose: () => void;
}) {
  if (!items.length) return null;
  const estimate = items.some((i) => i.isEstimate);
  const isRencana = mode === "rencana";
  return (
    <div className="px-4">
      <div className="border border-transparent bg-aurum-surface">
        <div className="flex items-center justify-between px-4 py-2 border-b border-aurum-border">
          <span className="text-xs font-body text-aurum-text-muted">
            {isRencana ? "Rencana terdekat" : "Toko terdekat"}
            {isRencana && total > items.length ? ` (${items.length} dari ${total})` : ""}
            {estimate ? " (garis lurus)" : ""}
          </span>
          <div className="flex items-center gap-3 text-xs">
            {!isRencana && (
              <button type="button" onClick={onSelectAll} className="text-aurum-accent underline">
                Pilih semua
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="text-aurum-text-muted text-base leading-none"
            >
              ×
            </button>
          </div>
        </div>
        <div className="divide-y divide-aurum-border">
          {items.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => (isRencana ? onFocus(t) : onToggle(t))}
              className="w-full flex items-center gap-3 px-4 py-2 text-left hover:bg-aurum-bg"
            >
              {isRencana ? (
                <span className="flex-shrink-0 min-w-5 h-5 px-1 rounded-full bg-aurum-accent text-aurum-on-accent flex items-center justify-center text-xs font-bold">
                  {i + 1}
                </span>
              ) : (
                <span
                  className={`flex-shrink-0 w-5 h-5 border-2 flex items-center justify-center text-xs font-bold ${
                    selected.has(t.id)
                      ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                      : "border-aurum-border text-transparent"
                  }`}
                >
                  ✓
                </span>
              )}
              <span className="flex-1 min-w-0 text-sm text-aurum-text truncate">
                {isRencana ? t.nama : `${i + 1}. ${t.nama}`}
              </span>
              <span className="flex-shrink-0 text-xs text-aurum-text-muted">{fmtJarak(t)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
