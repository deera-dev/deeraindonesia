import { ChoiceChips } from "@deera/shared/components/aurum";
import { TRIP_STATUS_LABEL, TRIP_STATUSES } from "../hooks";
import type { Trip, TripStatus } from "../schema";

function Line({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-base text-aurum-text whitespace-pre-line">
      <span className="block text-sm font-bold text-aurum-text-muted">{label}</span>
      {value}
    </p>
  );
}

export default function TripInfo({
  trip,
  onStatus,
}: {
  trip: Trip;
  onStatus: (status: TripStatus) => void;
}) {
  return (
    <div className="space-y-4 font-body">
      <ChoiceChips
        label="Status jadwal"
        options={TRIP_STATUSES.map((st) => ({
          value: st as TripStatus,
          label: TRIP_STATUS_LABEL[st],
        }))}
        value={[trip.status]}
        onToggle={(st) => {
          if (st !== trip.status) onStatus(st);
        }}
      />
      {trip.daerah?.length > 0 && <Line label="Daerah tujuan" value={trip.daerah.join(", ")} />}
      {trip.peserta?.length > 0 && <Line label="Yang berangkat" value={trip.peserta.join(", ")} />}
      {trip.catatan && <Line label="Catatan" value={trip.catatan} />}
    </div>
  );
}
