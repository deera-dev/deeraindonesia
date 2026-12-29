import { biayaPerKategori, fmtRp, summarizeTrip } from "../hooks";
import type { Trip } from "../schema";

const stat = "flex-1 min-w-max rounded-2xl bg-aurum-surface-raised px-3 py-2";

export default function TripBudget({ trip }: { trip: Trip }) {
  const s = summarizeTrip(trip);
  const kategori = biayaPerKategori(trip.biaya);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <div className={stat}>
          <p className="text-sm text-aurum-text-muted">Awal</p>
          <p className="text-sm font-extrabold tabular-nums text-aurum-text">{fmtRp(s.modal)}</p>
        </div>
        <div className={stat}>
          <p className="text-sm text-aurum-text-muted">Terpakai</p>
          <p className="text-sm font-extrabold tabular-nums text-aurum-text">{fmtRp(s.terpakai)}</p>
        </div>
        <div className={stat}>
          <p className="text-sm text-aurum-text-muted">Sisa</p>
          <p
            className={`text-sm font-semibold ${s.overBudget ? "text-aurum-danger" : "text-aurum-success"}`}
          >
            {fmtRp(s.sisa)}
          </p>
        </div>
      </div>
      {s.modal > 0 && (
        <div className="h-1.5 rounded-full overflow-hidden bg-aurum-border">
          <div
            className={`h-full ${s.overBudget ? "bg-aurum-danger" : "bg-aurum-accent"}`}
            style={{ width: `${s.persenModal}%` }}
          />
        </div>
      )}
      {kategori.length > 0 && (
        <p className="text-sm text-aurum-text-muted">
          {kategori.map((k) => `${k.label} ${fmtRp(k.total)}`).join(" · ")}
        </p>
      )}
    </div>
  );
}
