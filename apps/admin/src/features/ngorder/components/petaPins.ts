import type { LatLng, OptimizedRoute } from "@deera/shared/lib/geocode";
import type { usePelangganPins } from "../../pelanggan";
import type { Toko } from "../schema";

export type PelangganPin = ReturnType<typeof usePelangganPins>["pins"][number];

export type MarkerItem =
  | { kind: "toko"; id: string; lat: number; lng: number; data: Toko }
  | { kind: "pelanggan"; id: string; lat: number; lng: number; data: PelangganPin };

export type ActiveMarker = { kind: "toko"; data: Toko } | { kind: "pelanggan"; data: PelangganPin };

export type LocatedToko = Toko & LatLng;

export type PetaRoute = Omit<OptimizedRoute<LocatedToko>, "totalMinutes"> & {
  totalMinutes?: number;
  isFallback?: boolean;
};

export const INDONESIA_CENTER = { lat: -2.5, lng: 118 };
export const MAP_CONTAINER_STYLE = { height: "100%", width: "100%" };
const PIN_SIZE = { width: 28, height: 37 };

const _pinIconCache = new Map<string, google.maps.Icon>();
export function pinIcon(maps: typeof google.maps, url: string): google.maps.Icon {
  if (!_pinIconCache.has(url)) {
    _pinIconCache.set(url, {
      url,
      scaledSize: new maps.Size(PIN_SIZE.width, PIN_SIZE.height),
      anchor: new maps.Point(PIN_SIZE.width / 2, PIN_SIZE.height),
    });
  }
  return _pinIconCache.get(url)!;
}

export const PIN = {
  belum: "/pin-deera-kuning.png",
  tertarik: "/pin-deera-hijau.png",
  belumTertarik: "/pin-deera-merah.png",
  kosong: "/pin-deera-putih.png",
  pelPasti: "/pin-deera-biru.png",
  pelApprox: "/pin-deera-hitam.png",
  user: "/pin-lokasi-saat-ini.png",
};

export function tokoPinUrl(t: Toko) {
  if (t.status_approach !== "sudah") return PIN.belum;
  if (t.kesan === "tertarik") return PIN.tertarik;
  if (t.kesan === "belum_tertarik") return PIN.belumTertarik;
  return PIN.kosong;
}

export const LABEL_MIN_ZOOM = 14;

export const CLUSTER_MAX_ZOOM = 13;

export function clusterIcon(maps: typeof google.maps, items: MarkerItem[]): google.maps.Icon {
  const color = items.some((i) => i.kind === "toko") ? "#CAB170" : "#2563EB";
  const size = items.length < 10 ? 34 : items.length < 100 ? 40 : 46;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 2}" fill="${color}" stroke="#fff" stroke-width="2"/></svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new maps.Size(size, size),
    anchor: new maps.Point(size / 2, size / 2),
  };
}

export const isApproxPin = (p: { geocode_source?: string | null }) =>
  p.geocode_source === "approx-daerah" || p.geocode_source === "approx-nama";
export const orderLabel = (text: string): google.maps.MarkerLabel | undefined =>
  text ? { text, color: "#ffffff", fontSize: "11px", fontWeight: "700" } : undefined;

export const hasLoc = (t: Toko): t is Toko & LatLng => t.lat != null && t.lng != null;

export const MAX_RENCANA_TERDEKAT = 25;
