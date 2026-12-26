import { TRIP_STATUS_LABEL, TRIP_STATUSES } from "../hooks";
import type { Trip, TripStatus } from "../schema";

export default function TripInfo({
  trip,
  onStatus,
}: {
  trip: Trip;
  onStatus: (status: TripStatus) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <select
          aria-label="Status jadwal"
          value={trip.status}
          onChange={(e) => onStatus(e.target.value as TripStatus)}
          className="min-h-11 rounded-lg bg-aurum-surface border border-aurum-border px-3 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent"
        >
          {TRIP_STATUSES.map((st) => (
            <option key={st} value={st}>
              {TRIP_STATUS_LABEL[st]}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-1 min-w-0">
          {(trip.daerah ?? []).map((d) => (
            <span
              key={d}
              className="text-xs px-2 py-0.5 rounded-full bg-aurum-surface-raised text-aurum-text"
            >
              {d}
            </span>
          ))}
        </div>
      </div>
      {trip.peserta?.length > 0 && (
        <p className="text-xs text-aurum-text-muted">Berangkat: {trip.peserta.join(", ")}</p>
      )}
      {trip.catatan && (
        <p className="text-xs text-aurum-text-muted whitespace-pre-line">{trip.catatan}</p>
      )}
    </div>
  );
}
