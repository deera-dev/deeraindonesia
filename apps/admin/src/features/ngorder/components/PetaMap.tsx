import type { LatLng } from "@deera/shared/lib/geocode";
import {
  DirectionsRenderer,
  GoogleMap,
  Marker,
  OverlayViewF,
  Polyline,
} from "@react-google-maps/api";
import type { ReactNode } from "react";
import type { KunjunganStatus } from "../schema";
import {
  type ActiveMarker,
  clusterIcon,
  INDONESIA_CENTER,
  isApproxPin,
  LABEL_MIN_ZOOM,
  MAP_CONTAINER_STYLE,
  type MarkerItem,
  orderLabel,
  type PetaRoute,
  PIN,
  pinIcon,
  tokoPinUrl,
} from "./petaPins";

export interface PetaMapProps {
  maps: typeof google.maps;
  mapStyle: google.maps.MapTypeStyle[] | undefined;
  zoom: number;
  clusters: { lat: number; lng: number; items: MarkerItem[] }[];
  userPoint: LatLng | null;
  route: PetaRoute | null;
  straightRouteLine: LatLng[] | null;
  statusByToko: Map<string, KunjunganStatus>;
  moving: boolean;
  onLoad: (map: google.maps.Map) => void;
  onZoomChanged: () => void;
  onMapClick: (latLng: google.maps.LatLng | null) => void;
  onUserMove: (loc: LatLng) => void;
  onClusterClick: (g: { items: MarkerItem[] }) => void;
  onMarker: (marker: ActiveMarker) => void;
  children?: ReactNode;
}

export default function PetaMap({
  maps,
  mapStyle,
  zoom,
  clusters,
  userPoint,
  route,
  straightRouteLine,
  statusByToko,
  moving,
  onLoad,
  onZoomChanged,
  onMapClick,
  onUserMove,
  onClusterClick,
  onMarker,
  children,
}: PetaMapProps) {
  return (
    <GoogleMap
      mapContainerStyle={MAP_CONTAINER_STYLE}
      center={INDONESIA_CENTER}
      zoom={5}
      onLoad={onLoad}
      onZoomChanged={onZoomChanged}
      onClick={(e) => onMapClick(e?.latLng ?? null)}
      options={{
        disableDefaultUI: true,
        zoomControl: false,
        clickableIcons: false,
        styles: mapStyle,
        gestureHandling: "greedy",
        draggableCursor: moving ? "crosshair" : undefined,
      }}
    >
      {userPoint && (
        <Marker
          position={userPoint}
          icon={pinIcon(maps, PIN.user)}
          title="Titik Anda (geser untuk pindah)"
          draggable
          onDragEnd={(e) => e.latLng && onUserMove({ lat: e.latLng.lat(), lng: e.latLng.lng() })}
        />
      )}

      {clusters.map((g) => {
        if (g.items.length > 1) {
          return (
            <Marker
              key={`c-${g.items[0]!.kind}-${g.items[0]!.id}-${g.items.length}`}
              position={{ lat: g.lat, lng: g.lng }}
              icon={clusterIcon(maps, g.items)}
              label={{
                text: String(g.items.length),
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: "700",
              }}
              onClick={() => onClusterClick(g)}
            />
          );
        }
        const it = g.items[0]!;
        if (it.kind === "toko") {
          const t = it.data;
          const idx = route?.order.findIndex((p) => p.id === t.id);
          const st = statusByToko.get(t.id);
          const label =
            idx != null && idx >= 0
              ? String(idx + 1)
              : st === "selesai"
                ? "✓"
                : st === "berlangsung"
                  ? "•"
                  : "";
          return (
            <Marker
              key={`t-${t.id}`}
              position={{ lat: it.lat, lng: it.lng }}
              icon={pinIcon(maps, tokoPinUrl(t))}
              label={orderLabel(label)}
              onClick={() => onMarker({ kind: "toko", data: t })}
              title={t.nama}
            />
          );
        }
        const p = it.data;
        return (
          <Marker
            key={`p-${p.id}`}
            position={{ lat: it.lat, lng: it.lng }}
            icon={pinIcon(maps, isApproxPin(p) ? PIN.pelApprox : PIN.pelPasti)}
            onClick={() => onMarker({ kind: "pelanggan", data: p })}
            title={p.nama}
          />
        );
      })}

      {zoom >= LABEL_MIN_ZOOM &&
        clusters
          .flatMap((g) => {
            const it = g.items[0]!;
            return g.items.length === 1 && it.kind === "toko" ? [it] : [];
          })
          .map((it) => {
            const t = it.data;
            return (
              <OverlayViewF
                key={`l-${t.id}`}
                position={{ lat: it.lat, lng: it.lng }}
                mapPaneName="overlayLayer"
                getPixelPositionOffset={() => ({ x: 18, y: -30 })}
              >
                <div className="pointer-events-none whitespace-nowrap text-xs font-semibold text-aurum-text drop-shadow-[0_0_3px_rgba(255,255,255,0.95)] dark:drop-shadow-[0_0_3px_rgba(0,0,0,0.9)]">
                  {t.nama}
                </div>
              </OverlayViewF>
            );
          })}

      {children}

      {route?.directionsResult && (
        <DirectionsRenderer
          directions={route.directionsResult}
          options={{ suppressMarkers: true }}
        />
      )}
      {straightRouteLine && (
        <Polyline path={straightRouteLine} options={{ strokeColor: "#CAB170", strokeWeight: 3 }} />
      )}
    </GoogleMap>
  );
}
