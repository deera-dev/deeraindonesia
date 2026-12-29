import type { Toko } from "../schema";

export function buildGmapsDirUrl(
  origin: { lat: number; lng: number } | null | undefined,
  stops: Array<{ lat?: number | null; lng?: number | null } | null | undefined> | null | undefined,
): string | null {
  const list = (stops ?? []).filter(
    (p): p is { lat: number; lng: number } => !!p && p.lat != null && p.lng != null,
  );
  if (!list.length) return null;
  const ll = (p: { lat: number; lng: number }) => `${p.lat},${p.lng}`;
  const params = new URLSearchParams({
    api: "1",
    travelmode: "driving",
    destination: ll(list[list.length - 1]!),
  });
  if (origin) params.set("origin", ll(origin));
  if (list.length > 1) params.set("waypoints", list.slice(0, -1).map(ll).join("|"));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export interface ClusterPoint {
  lat: number;
  lng: number;
}

export interface ClusterResult<T> {
  lat: number;
  lng: number;
  items: T[];
}

export function clusterPoints<T extends ClusterPoint>(
  points: T[] | null | undefined,
  zoom: number,
  cellPx = 56,
): Array<ClusterResult<T>> {
  const scale = 256 * 2 ** zoom;
  const buckets = new Map<string, T[]>();
  for (const p of points ?? []) {
    const x = ((p.lng + 180) / 360) * scale;
    const sin = Math.sin((p.lat * Math.PI) / 180);
    const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
    const key = `${Math.floor(x / cellPx)}:${Math.floor(y / cellPx)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(p);
  }
  return [...buckets.values()].map((items) => ({
    lat: items.reduce((s, p) => s + p.lat, 0) / items.length,
    lng: items.reduce((s, p) => s + p.lng, 0) / items.length,
    items,
  }));
}

const GOOGLE_MAPS_LINK_RE =
  /^https?:\/\/(www\.|maps\.)?(google\.[a-z.]+|goo\.gl|share\.google|maps\.app\.goo\.gl)\//i;

export function isGoogleMapsLink(text: string | null | undefined): boolean {
  return GOOGLE_MAPS_LINK_RE.test((text ?? "").trim());
}

const MAPS_NAME_RE = /\/maps\/place\/([^/@]+)/;
const MAPS_DATA_LATLNG_RE = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/;
const MAPS_AT_LATLNG_RE = /@(-?\d+\.\d+),(-?\d+\.\d+)/;
const MAPS_Q_LATLNG_RE = /[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/;

export function parseGoogleMapsUrlLocal(
  url: string | null | undefined,
): { nama: string | null; lat: number | null; lng: number | null } | null {
  const u = (url ?? "").trim();
  if (!u) return null;
  let nama: string | null = null;
  const nameMatch = u.match(MAPS_NAME_RE);
  if (nameMatch) {
    const raw = nameMatch[1]!.replace(/\+/g, " ");
    try {
      nama = decodeURIComponent(raw);
    } catch {
      nama = raw;
    }
  }
  const latlng =
    u.match(MAPS_DATA_LATLNG_RE) ?? u.match(MAPS_AT_LATLNG_RE) ?? u.match(MAPS_Q_LATLNG_RE);
  const lat = latlng ? Number(latlng[1]) : null;
  const lng = latlng ? Number(latlng[2]) : null;
  if (!nama && lat == null) return null;
  return { nama, lat, lng };
}

export function buildGmapsPlaceUrl(toko: Partial<Toko> | null | undefined): string | null {
  const query = [toko?.nama, toko?.alamat]
    .map((s) => (s ?? "").trim())
    .filter(Boolean)
    .join(", ");
  if (query) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  if (toko?.lat != null && toko?.lng != null)
    return `https://www.google.com/maps/search/?api=1&query=${toko.lat},${toko.lng}`;
  return null;
}

interface MapStyleRule {
  featureType?: string;
  elementType?: string;
  stylers: Array<{ visibility?: string; color?: string }>;
}

const MAP_STYLE_BASE: MapStyleRule[] = [
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
];

const MAP_STYLE_DARK: MapStyleRule[] = [
  { elementType: "geometry", stylers: [{ color: "#1d1e22" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#9a9890" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#17181b" }] },
  {
    featureType: "administrative",
    elementType: "geometry.stroke",
    stylers: [{ color: "#3a3b40" }],
  },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#d8d2c2" }],
  },
  { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: "#1f2124" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#2c2d32" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#212226" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#8a8880" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#4a4436" }] },
  { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#2c2a24" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#d6b263" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0f1a22" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#4e6470" }] },
];

export function mapStyles(isDark: boolean): MapStyleRule[] {
  return isDark ? [...MAP_STYLE_DARK, ...MAP_STYLE_BASE] : MAP_STYLE_BASE;
}
