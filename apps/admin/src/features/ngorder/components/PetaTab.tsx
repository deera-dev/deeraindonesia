import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import type { LatLng } from "@deera/shared/lib/geocode";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePelangganPins } from "../../pelanggan";
import {
  buildGmapsDirUrl,
  useAutoGeocodeToko,
  useMapStyles,
  useMigrateLegacyRencana,
  useNgorderRealtime,
  usePetaFilter,
  usePetaRencana,
  useSetTokoLocationMutation,
} from "../hooks";
import type { Toko } from "../schema";
import NgorderModals, { type NgorderModal } from "./NgorderModals";
import NgorderSheet from "./NgorderSheet";
import PetaBottomBar from "./PetaBottomBar";
import PetaCariToko from "./PetaCariToko";
import PetaInfoWindow from "./PetaInfoWindow";
import PetaMap from "./PetaMap";
import PetaMapControls from "./PetaMapControls";
import PetaTopBar from "./PetaTopBar";
import { type ActiveMarker, hasLoc, type MarkerItem } from "./petaPins";
import { useGoogleMapsLoader, useNextShop, usePetaClusters, usePetaData } from "./usePetaData";
import { usePetaLokasi } from "./usePetaLokasi";

export default function PetaTab({
  tokoList,
  active = true,
}: {
  tokoList: Toko[];
  /** False while another tab covers the map. */
  active?: boolean;
}) {
  const listDocked = useWideScreen();
  useNgorderRealtime();
  const { pins: pelangganPins } = usePelangganPins();
  const setTokoLocation = useSetTokoLocationMutation();
  const rencana = usePetaRencana();
  useMigrateLegacyRencana(tokoList, rencana);
  const filter = usePetaFilter();
  const { setFilter } = filter;
  const { maps, mapsError } = useGoogleMapsLoader();
  const mapStyle = useMapStyles();
  const [showPelanggan, setShowPelanggan] = useState(false);
  const [activeMarker, setActiveMarker] = useState<ActiveMarker | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const [zoom, setZoom] = useState(5);
  const [showCari, setShowCari] = useState(false);
  const [showDaftar, setShowDaftar] = useState(false);
  const [modal, setModal] = useState<NgorderModal>(null);
  const [moveTarget, setMoveTarget] = useState<Toko | null>(null);
  // A detail column leaves the tabs within reach, and it must not follow to the next one.
  useEffect(() => {
    if (!active) setModal(null);
  }, [active]);

  const geocodeProgress = useAutoGeocodeToko(tokoList, !!maps && tokoList.length > 0);
  const {
    tokoById,
    daerahOptions,
    filteredToko,
    selected,
    visibleToko,
    routeStops,
    noLocCount,
    statusByToko,
  } = usePetaData(tokoList, rencana, filter);
  const {
    userPoint,
    locating,
    applyUserPoint,
    handleUseMyLocation,
    nearest,
    setNearest,
    nearestMode,
    rankingNearest,
    handleTerdekat,
    route,
    setRoute,
    computingRoute,
    handleHitungRute,
  } = usePetaLokasi({ mapRef, maps, routeStops, visibleToko });
  const nearestShown = useMemo(
    () =>
      nearestMode === "rencana"
        ? nearest.filter((t) => routeStops.some((r) => r.id === t.id))
        : nearest,
    [nearest, nearestMode, routeStops],
  );
  const { jarakByToko, routeTokoIds, next } = useNextShop({
    rows: rencana.rows,
    tokoById,
    nearestMode,
    nearestShown,
    routeStops,
    route,
    userPoint,
  });

  useSearchTarget(
    "/penjualan/ngorder#peta",
    ({ open, create }) => {
      const toko = open ? tokoById.get(open) : undefined;
      if (toko) setModal({ type: "detail", toko });
      if (create) setModal({ type: "form", toko: null });
    },
    tokoList.length > 0,
  );

  function toggleSelect(t: Toko) {
    rencana.toggle(t.id);
    setRoute(null);
  }

  function openSheet(tab?: "rencana" | "semua") {
    if (tab) setFilter({ sheetTab: tab });
    setShowDaftar(true);
  }

  function focusToko(item: Toko) {
    const t = tokoById.get(item.id) ?? item;
    setShowDaftar(false);
    const m = mapRef.current;
    if (m && hasLoc(t)) {
      m.panTo({ lat: t.lat, lng: t.lng });
      if ((m.getZoom() ?? 0) < 16) m.setZoom(16);
    }
    setActiveMarker({ kind: "toko", data: t });
  }

  function placePin(t: Toko) {
    setShowDaftar(false);
    setActiveMarker(null);
    setMoveTarget(t);
  }

  function selectAllNearest() {
    rencana.addMany(nearest.map((t) => t.id));
    setRoute(null);
  }

  function handleMapClick(latLng: google.maps.LatLng | null) {
    if (moveTarget && latLng) {
      const t = moveTarget;
      setMoveTarget(null);
      setTokoLocation
        .mutateAsync({ id: t.id, lat: latLng.lat(), lng: latLng.lng(), source: "manual" })
        .then(() => toast.success(`Pin ${t.nama} dipindahkan.`))
        .catch((err: unknown) => toast.error(friendlyError("memindahkan pin", err)));
      return;
    }
    setActiveMarker(null);
  }

  function zoomBy(delta: number) {
    const m = mapRef.current;
    if (m) m.setZoom((m.getZoom() ?? 5) + delta);
  }

  function handleClusterClick(g: { items: MarkerItem[] }) {
    const m = mapRef.current;
    if (!m || !maps) return;
    const b = new maps.LatLngBounds();
    g.items.forEach((i) => b.extend({ lat: i.lat, lng: i.lng }));
    m.fitBounds(b, 60);
  }

  const clusters = usePetaClusters({ visibleToko, pelangganPins, showPelanggan, selected, zoom });

  const straightRouteLine =
    route && !route.directionsResult
      ? [userPoint ?? routeStops[0], ...route.order]
          .filter((p): p is LatLng => !!p)
          .map((p) => ({ lat: p.lat, lng: p.lng }))
      : null;
  const gmapsUrl = route?.order?.length ? buildGmapsDirUrl(userPoint, route.order) : null;

  const activeRencana =
    activeMarker?.kind === "toko" ? rencana.byToko.get(activeMarker.data.id) : undefined;

  return (
    <div className="absolute inset-0 isolate bg-aurum-bg">
      <div className={`absolute inset-0 ${listDocked ? "left-[420px] 2xl:left-[480px]" : ""}`}>
        <div className="absolute inset-0">
          {mapsError && (
            <div className="h-full flex items-center justify-center text-sm text-red-600 text-center px-4">
              {mapsError}
            </div>
          )}
          {!mapsError && !maps && (
            <div className="h-full flex items-center justify-center text-sm text-aurum-text-muted">
              Memuat peta...
            </div>
          )}
          {maps && (
            <PetaMap
              maps={maps}
              mapStyle={mapStyle}
              zoom={zoom}
              clusters={clusters}
              userPoint={userPoint}
              route={route}
              straightRouteLine={straightRouteLine}
              statusByToko={statusByToko}
              moving={!!moveTarget}
              onLoad={(m) => {
                mapRef.current = m;
              }}
              onZoomChanged={() => mapRef.current && setZoom(mapRef.current.getZoom() ?? 5)}
              onMapClick={handleMapClick}
              onUserMove={applyUserPoint}
              onClusterClick={handleClusterClick}
              onMarker={setActiveMarker}
            >
              {activeMarker && (
                <PetaInfoWindow
                  marker={activeMarker}
                  selected={activeMarker.kind === "toko" && selected.has(activeMarker.data.id)}
                  rencanaRow={activeRencana}
                  onClose={() => setActiveMarker(null)}
                  onToggle={toggleSelect}
                  onFeedback={(row) => setModal({ type: "feedback", row })}
                  onDetail={(t) => setModal({ type: "detail", toko: t })}
                  onMovePin={(t) => {
                    setMoveTarget(t);
                    setActiveMarker(null);
                  }}
                />
              )}
            </PetaMap>
          )}
        </div>

        <PetaTopBar
          tokoList={tokoList}
          daerahOptions={daerahOptions}
          rencanaCount={selected.size}
          showPelanggan={showPelanggan}
          canTerdekat={!!userPoint}
          terdekatActive={nearest.length > 0}
          terdekatFromRencana={routeStops.length > 0}
          rankingNearest={rankingNearest}
          locating={locating}
          geocodeProgress={geocodeProgress}
          moveTargetName={moveTarget?.nama ?? null}
          onPickPoint={applyUserPoint}
          onLocate={handleUseMyLocation}
          onOpenRencana={() => openSheet("rencana")}
          onTogglePelanggan={() => setShowPelanggan((v) => !v)}
          onTerdekat={handleTerdekat}
          onCari={() => setShowCari(true)}
          onTambah={() => setModal({ type: "form", toko: null })}
          onCancelMove={() => setMoveTarget(null)}
        />

        <PetaMapControls
          bottomClass={next ? (route ? "bottom-[252px]" : "bottom-[196px]") : undefined}
          locating={locating}
          showPelanggan={showPelanggan}
          onZoomIn={() => zoomBy(1)}
          onZoomOut={() => zoomBy(-1)}
          onLocate={handleUseMyLocation}
        />

        <PetaBottomBar
          next={next}
          onCatat={(row) => setModal({ type: "feedback", row })}
          nearestShown={nearestShown}
          nearestMode={nearestMode}
          sheetOpen={showDaftar && !listDocked}
          listOpen={listDocked}
          selected={selected}
          visibleCount={visibleToko.length}
          noLocCount={noLocCount}
          routeStopCount={routeStops.length}
          computingRoute={computingRoute}
          route={route}
          gmapsUrl={gmapsUrl}
          onToggle={toggleSelect}
          onSelectAll={selectAllNearest}
          onFocus={focusToko}
          onCloseNearest={() => setNearest([])}
          onOpenSheet={() => openSheet()}
          onHitungRute={handleHitungRute}
        />
      </div>

      {(listDocked || showDaftar) && (
        <NgorderSheet
          tokoList={tokoList}
          filteredToko={filteredToko}
          daerahOptions={daerahOptions}
          rencana={rencana}
          jarakByToko={jarakByToko}
          routeTokoIds={routeTokoIds}
          docked={listDocked}
          onClose={() => setShowDaftar(false)}
          onFeedback={(row) => setModal({ type: "feedback", row })}
          onOpenToko={(t) => setModal({ type: "detail", toko: t })}
          onEdit={(t) => setModal({ type: "form", toko: t })}
          onAdd={() => setModal({ type: "form", toko: null })}
          onPlacePin={placePin}
          onFocus={focusToko}
        />
      )}
      {createPortal(
        <NgorderModals
          modal={modal}
          setModal={setModal}
          tokoById={tokoById}
          daerahOptions={daerahOptions}
          rencana={rencana}
        />,
        document.body,
      )}
      {showCari &&
        createPortal(
          <PetaCariToko
            tokoList={tokoList}
            center={userPoint}
            onClose={() => setShowCari(false)}
          />,
          document.body,
        )}
    </div>
  );
}
