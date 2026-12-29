import { Badge, type BadgeProps } from "@deera/shared/components/aurum";
import { fmtRp, fmtTanggalRange, summarizeTrip, TRIP_STATUS_LABEL } from "../hooks";
import type { Trip } from "../schema";

const STATUS_TONE: Record<string, NonNullable<BadgeProps["status"]>> = {
  rencana: "neutral",
  berjalan: "info",
  selesai: "success",
  batal: "danger",
};

export default function TripCard({ trip, onOpen }: { trip: Trip; onOpen: (id: string) => void }) {
  const s = summarizeTrip(trip);
  return (
    <button
      type="button"
      onClick={() => onOpen(trip.id)}
      className="w-full text-left rounded-[22px] px-4 py-3 bg-aurum-surface border border-transparent hover:border-aurum-accent transition"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-body text-base font-extrabold text-aurum-text">{trip.nama}</p>
        <Badge status={STATUS_TONE[trip.status] ?? "neutral"} className="flex-shrink-0">
          {TRIP_STATUS_LABEL[trip.status] ?? trip.status}
        </Badge>
      </div>
      <p className="text-sm text-aurum-text-muted mt-0.5">
        {fmtTanggalRange(trip.tanggal_mulai, trip.tanggal_selesai)} · {s.hari} hari
        {trip.peserta?.length ? ` · ${trip.peserta.length} orang` : ""}
      </p>
      {trip.daerah?.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1.5">
          {trip.daerah.map((d) => (
            <span
              key={d}
              className="text-sm px-2 rounded-full py-0.5 bg-aurum-surface-raised text-aurum-text"
            >
              {d}
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between text-sm text-aurum-text-muted mt-2">
        <span>
          Toko {s.dikunjungi}/{s.totalToko}
          {s.sampelBawa > 0 ? ` · Sampel ${s.sampelTerbagi}/${s.sampelBawa}` : ""}
        </span>
        {s.modal > 0 && (
          <span className={s.overBudget ? "text-aurum-danger" : ""}>
            {fmtRp(s.terpakai)} / {fmtRp(s.modal)}
          </span>
        )}
      </div>
      {s.modal > 0 && (
        <div className="h-1.5 rounded-full overflow-hidden bg-aurum-surface-raised mt-1">
          <div
            className={`h-full ${s.overBudget ? "bg-aurum-danger" : "bg-aurum-accent"}`}
            style={{ width: `${s.persenModal}%` }}
          />
        </div>
      )}
    </button>
  );
}
