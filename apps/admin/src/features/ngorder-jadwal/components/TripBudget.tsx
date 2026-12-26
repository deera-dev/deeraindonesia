import { biayaPerKategori, fmtRp, summarizeTrip } from "../hooks";
import type { Trip } from "../schema";

const stat = "flex-1 rounded-lg border border-aurum-border px-3 py-2";

export default function TripBudget({ trip }: { trip: Trip }) {
  const s = summarizeTrip(trip);
  const kategori = biayaPerKategori(trip.biaya);
  return (
    <>
      <div className="flex gap-2">
        <div className={stat}>
          <p className="text-xs text-aurum-text-muted">Awal</p>
          <p className="text-sm font-semibold text-aurum-text">{fmtRp(s.modal)}</p>
        </div>
        <div className={stat}>
          <p className="text-xs text-aurum-text-muted">Terpakai</p>
          <p className="text-sm font-semibold text-aurum-text">{fmtRp(s.terpakai)}</p>
        </div>
        <div className={stat}>
          <p className="text-xs text-aurum-text-muted">Sisa</p>
          <p
            className={`text-sm font-semibold ${s.overBudget ? "text-aurum-danger" : "text-aurum-success"}`}
          >
            {fmtRp(s.sisa)}
          </p>
        </div>
      </div>
      {s.modal > 0 && (
        <div className="h-1.5 bg-aurum-surface-raised">
          <div
            className={`h-full ${s.overBudget ? "bg-aurum-danger" : "bg-aurum-accent"}`}
            style={{ width: `${s.persenModal}%` }}
          />
        </div>
      )}
      {kategori.length > 0 && (
        <p className="text-xs text-aurum-text-muted">
          {kategori.map((k) => `${k.label} ${fmtRp(k.total)}`).join(" · ")}
        </p>
      )}
    </>
  );
}
