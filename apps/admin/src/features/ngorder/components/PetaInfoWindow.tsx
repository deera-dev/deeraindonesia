import { InfoWindow } from "@react-google-maps/api";
import { buildWaLink } from "../../blast";
import { KESAN_LABEL, KUNJUNGAN_STATUS_LABEL, STATUS_APPROACH_LABEL } from "../hooks";
import type { Toko, TokoKunjungan } from "../schema";
import { type ActiveMarker, isApproxPin } from "./petaPins";

export default function PetaInfoWindow({
  marker,
  selected,
  rencanaRow,
  onClose,
  onToggle,
  onFeedback,
  onDetail,
  onMovePin,
}: {
  marker: ActiveMarker;
  selected: boolean;
  rencanaRow: TokoKunjungan | undefined;
  onClose: () => void;
  onToggle: (t: Toko) => void;
  onFeedback: (row: TokoKunjungan) => void;
  onDetail: (t: Toko) => void;
  onMovePin: (t: Toko) => void;
}) {
  const alamat = marker.data.alamat || (marker.kind === "toko" ? marker.data.daerah : null);
  return (
    <InfoWindow
      position={{
        lat: marker.data.lat as number,
        lng: marker.data.lng as number,
      }}
      onCloseClick={onClose}
    >
      <div className="text-xs text-gray-800 max-w-[220px] space-y-1">
        <p className="font-semibold">{marker.data.nama}</p>
        {marker.kind === "toko" && (
          <p className="text-gray-600">
            {STATUS_APPROACH_LABEL[marker.data.status_approach] ?? marker.data.status_approach}
            {marker.data.kesan ? ` · ${KESAN_LABEL[marker.data.kesan] ?? marker.data.kesan}` : ""}
          </p>
        )}
        {rencanaRow && (
          <p className="text-amber-700">Rencana: {KUNJUNGAN_STATUS_LABEL[rencanaRow.status]}</p>
        )}
        {alamat && <p className="text-gray-500">{alamat}</p>}
        {marker.kind === "pelanggan" && isApproxPin(marker.data) && (
          <p className="text-amber-600">Lokasi perkiraan</p>
        )}
        <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs font-semibold">
          {marker.kind === "toko" && (
            <button
              type="button"
              onClick={() => onToggle(marker.data as Toko)}
              className="text-amber-700 underline"
            >
              {selected ? "Keluarkan" : "+ Rencana"}
            </button>
          )}
          {rencanaRow && (
            <button
              type="button"
              onClick={() => onFeedback(rencanaRow)}
              className="text-amber-700 underline"
            >
              Catatan
            </button>
          )}
          {marker.kind === "toko" && (
            <button
              type="button"
              onClick={() => onDetail(marker.data as Toko)}
              className="text-gray-700 underline"
            >
              Detail
            </button>
          )}
          {marker.kind === "toko" && (
            <button
              type="button"
              onClick={() => onMovePin(marker.data as Toko)}
              className="text-sky-700 underline"
            >
              Pindahkan pin
            </button>
          )}
          {marker.data.no_hp && (
            <a
              href={buildWaLink(marker.data.no_hp, `Halo ${marker.data.nama}`)}
              target="_blank"
              rel="noreferrer"
              className="text-green-700 underline"
            >
              WA
            </a>
          )}
        </div>
      </div>
    </InfoWindow>
  );
}
