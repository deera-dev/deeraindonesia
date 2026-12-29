import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import {
  computeOptimizedRoute,
  type LatLng,
  nearestNeighborRoute,
  type Ranked,
  rankNearestByRoad,
} from "@deera/shared/lib/geocode";
import { type RefObject, useEffect, useRef, useState } from "react";
import type { Toko } from "../schema";
import { type LocatedToko, MAX_RENCANA_TERDEKAT, type PetaRoute } from "./petaPins";

export function usePetaLokasi({
  mapRef,
  maps,
  routeStops,
  visibleToko,
}: {
  mapRef: RefObject<google.maps.Map | null>;
  maps: typeof google.maps | null;
  routeStops: LocatedToko[];
  visibleToko: Toko[];
}) {
  const [userPoint, setUserPoint] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [computingRoute, setComputingRoute] = useState(false);
  const [route, setRoute] = useState<PetaRoute | null>(null);
  const [nearest, setNearest] = useState<Ranked<Toko>[]>([]);
  const [rankingNearest, setRankingNearest] = useState(false);
  const [nearestMode, setNearestMode] = useState<"rencana" | "semua" | null>(null);

  function applyUserPoint(loc: LatLng) {
    setUserPoint(loc);
    setRoute(null);
    setNearest([]);
    const m = mapRef.current;
    if (m) {
      m.panTo(loc);
      if ((m.getZoom() ?? 0) < 15) m.setZoom(15);
    }
  }

  function handleUseMyLocation(silent: unknown = false) {
    if (!("geolocation" in navigator)) {
      if (silent !== true) toast.error("Browser ini tidak mendukung GPS.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyUserPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (silent === true) return;
        toast.error(
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak - aktifkan di browser, atau cari alamat."
            : "Gagal mengambil lokasi GPS.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const autoLocatedRef = useRef(false);
  useEffect(() => {
    if (!maps || autoLocatedRef.current) return;
    autoLocatedRef.current = true;
    setTimeout(() => handleUseMyLocation(true), 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maps]);

  async function handleTerdekat() {
    if (!userPoint) return;
    const fromRencana = routeStops.length > 0;
    setRankingNearest(true);
    try {
      const ranked = fromRencana
        ? await rankNearestByRoad(userPoint, routeStops, { top: MAX_RENCANA_TERDEKAT })
        : await rankNearestByRoad(userPoint, visibleToko);
      setNearestMode(fromRencana ? "rencana" : "semua");
      setNearest(ranked);
    } catch (err) {
      toast.error(friendlyError("menghitung toko terdekat", err));
    } finally {
      setRankingNearest(false);
    }
  }

  async function handleHitungRute() {
    const points = routeStops;
    if (!points.length) return;
    const start = userPoint ?? points[0]!;
    const toOrder = userPoint ? points : points.slice(1);
    if (!toOrder.length) {
      setRoute({ order: [], totalKm: 0, totalMinutes: 0, directionsResult: null });
      return;
    }
    setComputingRoute(true);
    try {
      setRoute(await computeOptimizedRoute(start, toOrder));
    } catch (err) {
      console.error("[rute ngorder]", err);
      toast.error("Rute Google Maps gagal dimuat. Urutan memakai perkiraan jarak lurus.");
      setRoute({
        ...nearestNeighborRoute(toOrder, start),
        directionsResult: null,
        isFallback: true,
      });
    } finally {
      setComputingRoute(false);
    }
  }

  return {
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
  };
}
