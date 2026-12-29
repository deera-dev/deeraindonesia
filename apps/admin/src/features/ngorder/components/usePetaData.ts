import { friendlyError } from "@deera/shared/lib/friendlyError";
import { haversineKm, type LatLng, loadGoogleMaps, type Ranked } from "@deera/shared/lib/geocode";
import { useEffect, useMemo, useState } from "react";
import type { usePelangganPins } from "../../pelanggan";
import {
  buildGmapsDirUrl,
  buildGmapsPlaceUrl,
  clusterPoints,
  distinctDaerahList,
  filterToko,
  isVisitOpen,
  orderKunjungan,
  tokoWithLocation,
  type usePetaFilter,
  type usePetaRencana,
} from "../hooks";
import type { JarakInfo, Toko, TokoKunjungan } from "../schema";
import type { NextShop } from "./NextShopCard";
import {
  CLUSTER_MAX_ZOOM,
  hasLoc,
  type LocatedToko,
  type MarkerItem,
  type PetaRoute,
} from "./petaPins";

export function useGoogleMapsLoader() {
  const [maps, setMaps] = useState<typeof google.maps | null>(null);
  const [mapsError, setMapsError] = useState<string | null>(null);
  useEffect(() => {
    loadGoogleMaps()
      .then((g) => setMaps(g))
      .catch((err: unknown) => setMapsError(friendlyError("memuat Google Maps", err)));
  }, []);
  return { maps, mapsError };
}

export function usePetaData(
  tokoList: Toko[],
  rencana: ReturnType<typeof usePetaRencana>,
  { search, daerah: filterDaerah, approach }: ReturnType<typeof usePetaFilter>,
) {
  const tokoById = useMemo(() => new Map(tokoList.map((t) => [t.id, t])), [tokoList]);
  const daerahOptions = useMemo(() => distinctDaerahList(tokoList), [tokoList]);
  const filteredToko = useMemo(
    () => filterToko(tokoList, { search, daerah: filterDaerah, approach }),
    [tokoList, search, filterDaerah, approach],
  );
  const selected = useMemo(() => {
    const map = new Map<string, Toko>();
    rencana.rows.forEach((r) => {
      const t = tokoById.get(r.toko_id);
      if (t) map.set(t.id, t);
    });
    return map;
  }, [rencana.rows, tokoById]);
  const visibleToko = useMemo(() => {
    const ids = new Set(filteredToko.map((t) => t.id));
    return tokoWithLocation([
      ...filteredToko,
      ...[...selected.values()].filter((t) => !ids.has(t.id)),
    ]);
  }, [filteredToko, selected]);
  const routeStops = useMemo(
    () =>
      [...selected.values()].filter(hasLoc).filter((t) => {
        const st = rencana.byToko.get(t.id)?.status;
        return st !== "selesai" && st !== "batal";
      }),
    [selected, rencana.byToko],
  );
  const noLocCount = tokoList.length - tokoWithLocation(tokoList).length;
  const statusByToko = useMemo(
    () => new Map(rencana.rows.map((r) => [r.toko_id, r.status])),
    [rencana.rows],
  );
  return {
    tokoById,
    daerahOptions,
    filteredToko,
    selected,
    visibleToko,
    routeStops,
    noLocCount,
    statusByToko,
  };
}

export function usePetaClusters({
  visibleToko,
  pelangganPins,
  showPelanggan,
  selected,
  zoom,
}: {
  visibleToko: Toko[];
  pelangganPins: ReturnType<typeof usePelangganPins>["pins"];
  showPelanggan: boolean;
  selected: Map<string, Toko>;
  zoom: number;
}) {
  return useMemo(() => {
    const toko: MarkerItem[] = visibleToko.filter(hasLoc).map((t) => ({
      kind: "toko",
      id: t.id,
      lat: t.lat,
      lng: t.lng,
      data: t,
    }));
    const pel: MarkerItem[] = showPelanggan
      ? pelangganPins.map((p) => ({
          kind: "pelanggan",
          id: p.id,
          lat: p.lat as number,
          lng: p.lng as number,
          data: p,
        }))
      : [];
    const forced = toko.filter((p) => selected.has(p.id));
    const rest = [...toko.filter((p) => !selected.has(p.id)), ...pel];
    const single = (p: MarkerItem) => ({ lat: p.lat, lng: p.lng, items: [p] });
    const groups = zoom > CLUSTER_MAX_ZOOM ? rest.map(single) : clusterPoints(rest, zoom);
    return [...forced.map(single), ...groups];
  }, [visibleToko, pelangganPins, showPelanggan, selected, zoom]);
}

export function useNextShop({
  rows,
  tokoById,
  nearestMode,
  nearestShown,
  routeStops,
  route,
  userPoint,
}: {
  rows: TokoKunjungan[];
  tokoById: ReadonlyMap<string, Toko>;
  nearestMode: "rencana" | "semua" | null;
  nearestShown: Ranked<Toko>[];
  routeStops: LocatedToko[];
  route: PetaRoute | null;
  userPoint: LatLng | null;
}) {
  // Road distances when they were asked for, else straight lines from the GPS point.
  const jarakByToko = useMemo<ReadonlyMap<string, JarakInfo> | null>(() => {
    if (nearestMode === "rencana" && nearestShown.length)
      return new Map(nearestShown.map((t) => [t.id, t]));
    if (!userPoint || routeStops.length === 0) return null;
    return new Map(
      routeStops.map((t) => [
        t.id,
        { distanceKm: haversineKm(userPoint, { lat: t.lat, lng: t.lng }), isEstimate: true },
      ]),
    );
  }, [nearestMode, nearestShown, userPoint, routeStops]);
  const routeTokoIds = useMemo(() => (route?.order ?? []).map((t) => t.id), [route]);

  const next = useMemo<NextShop | null>(() => {
    const row = orderKunjungan(rows, jarakByToko, routeTokoIds).find(
      (r) => isVisitOpen(r) && !r.id.startsWith("tmp-") && tokoById.has(r.toko_id),
    );
    const toko = row && tokoById.get(row.toko_id);
    if (!row || !toko) return null;
    return {
      row,
      toko,
      jarak: jarakByToko?.get(toko.id) ?? null,
      directionsUrl: buildGmapsDirUrl(userPoint, [toko]) ?? buildGmapsPlaceUrl(toko),
    };
  }, [rows, tokoById, jarakByToko, routeTokoIds, userPoint]);

  return { jarakByToko, routeTokoIds, next };
}
