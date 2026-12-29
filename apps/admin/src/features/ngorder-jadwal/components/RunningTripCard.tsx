import { Button } from "@deera/shared/components/aurum";
import { fmtRp, fmtTanggalRange, summarizeTrip } from "../hooks";
import type { Trip } from "../schema";
import type { TripTab } from "./TripDetailModal";

export default function RunningTripCard({
  trip,
  onOpen,
}: {
  trip: Trip;
  onOpen: (id: string, tab: TripTab) => void;
}) {
  const s = summarizeTrip(trip);
  return (
    <section
      aria-label={`Jadwal berjalan ${trip.nama}`}
      className="rounded-[22px] bg-aurum-surface p-4 space-y-3 font-body"
    >
      <div>
        <p className="text-sm font-bold text-aurum-success">
          {trip.status === "berjalan" ? "Lagi jalan" : "Dijadwalkan hari ini"}
        </p>
        <h2 className="text-xl font-extrabold leading-snug text-aurum-text break-words">
          {trip.nama}
        </h2>
        <p className="text-sm font-semibold text-aurum-text-muted">
          {fmtTanggalRange(trip.tanggal_mulai, trip.tanggal_selesai)} · Toko {s.dikunjungi} dari{" "}
          {s.totalToko}
        </p>
        {s.modal > 0 && (
          <p
            className={`text-sm font-semibold ${s.overBudget ? "text-aurum-danger" : "text-aurum-text-muted"}`}
          >
            Sisa modal {fmtRp(s.sisa)}
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="highlight" onClick={() => onOpen(trip.id, "toko")}>
          Lihat toko
        </Button>
        <Button variant="outline" onClick={() => onOpen(trip.id, "biaya")}>
          + Biaya
        </Button>
      </div>
    </section>
  );
}
