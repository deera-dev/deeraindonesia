import type { Ranked } from "@deera/shared/lib/geocode";
import type { Toko } from "../schema";
import PetaTerdekat from "./PetaTerdekat";
import type { PetaRoute } from "./petaPins";

export interface PetaBottomBarProps {
  nearestShown: Ranked<Toko>[];
  nearestMode: "rencana" | "semua" | null;
  sheetOpen: boolean;
  selected: Map<string, Toko>;
  visibleCount: number;
  noLocCount: number;
  routeStopCount: number;
  computingRoute: boolean;
  route: PetaRoute | null;
  gmapsUrl: string | null;
  onToggle: (t: Toko) => void;
  onSelectAll: () => void;
  onFocus: (t: Toko) => void;
  onCloseNearest: () => void;
  onOpenSheet: () => void;
  onHitungRute: () => void;
}

export default function PetaBottomBar({
  nearestShown,
  nearestMode,
  sheetOpen,
  selected,
  visibleCount,
  noLocCount,
  routeStopCount,
  computingRoute,
  route,
  gmapsUrl,
  onToggle,
  onSelectAll,
  onFocus,
  onCloseNearest,
  onOpenSheet,
  onHitungRute,
}: PetaBottomBarProps) {
  return (
    <div className="absolute bottom-3 inset-x-3 flex flex-col gap-2 pointer-events-none [&>*]:pointer-events-auto">
      {nearestShown.length > 0 && !sheetOpen && (
        <div className="max-h-[40vh] overflow-y-auto rounded-2xl shadow-xl bg-aurum-surface [&>div]:px-0 [&>div>div]:border-0">
          <PetaTerdekat
            items={nearestShown}
            mode={nearestMode}
            total={routeStopCount}
            selected={selected}
            onToggle={onToggle}
            onSelectAll={onSelectAll}
            onFocus={onFocus}
            onClose={onCloseNearest}
          />
        </div>
      )}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenSheet}
          className="flex-1 min-w-0 flex items-center justify-between gap-3 rounded-full shadow-xl bg-aurum-surface px-5 py-3 text-left"
        >
          <span className="min-w-0 text-sm font-semibold text-aurum-text truncate">
            {visibleCount} toko
            {selected.size > 0 && (
              <span className="text-aurum-accent"> · {selected.size} rencana</span>
            )}
            {noLocCount > 0 && (
              <span className="block text-xs font-normal text-amber-600">
                {noLocCount} belum ada titik
              </span>
            )}
          </span>
          <span className="flex-shrink-0 whitespace-nowrap text-xs font-semibold text-aurum-text-muted">
            Daftar ▲
          </span>
        </button>
        {routeStopCount > 0 && (
          <button
            type="button"
            onClick={onHitungRute}
            disabled={computingRoute}
            className="flex-shrink-0 rounded-full shadow-xl bg-aurum-accent hover:bg-aurum-accent-hover text-aurum-on-accent px-5 py-3 text-sm font-semibold disabled:opacity-50 transition"
          >
            {computingRoute ? "Menghitung..." : `Rute (${routeStopCount})`}
          </button>
        )}
      </div>
      {route && (
        <div className="flex items-center justify-between gap-3 rounded-2xl shadow-xl bg-aurum-surface px-4 py-2.5 text-xs text-aurum-text">
          <span>
            ≈ {route.totalKm.toFixed(1)} km
            {route.directionsResult
              ? ` · ${Math.round(route.totalMinutes ?? 0)} mnt`
              : " (garis lurus)"}
          </span>
          {gmapsUrl && (
            <a
              href={gmapsUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-aurum-accent"
            >
              Buka di Google Maps
            </a>
          )}
        </div>
      )}
    </div>
  );
}
