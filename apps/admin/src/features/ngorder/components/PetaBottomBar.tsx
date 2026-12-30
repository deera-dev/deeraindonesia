import { Button } from "@deera/shared/components/aurum";
import type { Ranked } from "@deera/shared/lib/geocode";
import type { Toko, TokoKunjungan } from "../schema";
import NextShopCard, { type NextShop } from "./NextShopCard";
import PetaTerdekat from "./PetaTerdekat";
import type { PetaRoute } from "./petaPins";

export interface PetaBottomBarProps {
  next: NextShop | null;
  onCatat: (row: TokoKunjungan) => void;
  nearestShown: Ranked<Toko>[];
  nearestMode: "rencana" | "semua" | null;
  sheetOpen: boolean;
  /** The list stands beside the map, so there is nothing to open. */
  listOpen?: boolean;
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
  next,
  onCatat,
  nearestShown,
  nearestMode,
  sheetOpen,
  listOpen = false,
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
  const counts = (
    <span className="min-w-0 truncate text-sm font-semibold text-aurum-text">
      {visibleCount} toko
      {selected.size > 0 && <span className="text-aurum-accent"> · {selected.size} rencana</span>}
      {noLocCount > 0 && !next && (
        <span className="block text-sm font-normal text-aurum-warning">
          {noLocCount} belum ada titik
        </span>
      )}
    </span>
  );
  return (
    <div className="absolute bottom-3 inset-x-3 xl:right-auto xl:w-[440px] flex flex-col gap-2 pointer-events-none [&>*]:pointer-events-auto">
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
      <div className="rounded-[22px] shadow-xl bg-aurum-surface">
        {next && nearestShown.length === 0 && (
          <NextShopCard next={next} onCatat={onCatat} onFocus={onFocus} />
        )}
        <div className="flex items-center gap-2 pl-4 pr-2 py-1 font-body">
          {listOpen ? (
            <div className="flex-1 min-w-0 min-h-11 flex items-center">{counts}</div>
          ) : (
            <button
              type="button"
              onClick={onOpenSheet}
              className="flex-1 min-w-0 min-h-11 flex items-center justify-between gap-3 text-left"
            >
              {counts}
              <span className="flex-shrink-0 text-sm font-bold text-aurum-text underline underline-offset-4">
                Daftar
              </span>
            </button>
          )}
          {routeStopCount > 0 && (
            <Button size="sm" variant="ghost" onClick={onHitungRute} disabled={computingRoute}>
              {computingRoute ? "Menghitung..." : `Rute (${routeStopCount})`}
            </Button>
          )}
        </div>
      </div>
      {route && (
        <div className="flex items-center justify-between gap-3 rounded-2xl shadow-xl bg-aurum-surface pl-4 pr-3 text-sm text-aurum-text">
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
              className="min-h-11 inline-flex items-center font-bold text-aurum-accent underline underline-offset-4"
            >
              Buka di Google Maps
            </a>
          )}
        </div>
      )}
    </div>
  );
}
