import { useMemo, useState } from "react";
import type { Toko } from "../../ngorder/schema";
import { fmtTanggalRange, localDateStr, tripsInMonth, tripsOnDate, useTripsQuery } from "../hooks";
import type { Trip } from "../schema";
import JadwalKalender from "./JadwalKalender";
import TripCard from "./TripCard";
import TripDetailModal from "./TripDetailModal";
import TripFormModal from "./TripFormModal";

export default function JadwalTab({
  tokoList,
  daerahOptions,
}: {
  tokoList: Toko[];
  daerahOptions: string[];
}) {
  const { data: trips = [], isLoading, isError, error } = useTripsQuery();
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Trip | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const shown = useMemo(
    () =>
      selectedDate
        ? tripsOnDate(trips, selectedDate)
        : tripsInMonth(trips, cursor.year, cursor.month),
    [trips, selectedDate, cursor],
  );

  function shiftMonth(delta: number) {
    const d = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
    setSelectedDate(null);
  }

  function goToday() {
    setCursor({ year: now.getFullYear(), month: now.getMonth() });
    setSelectedDate(localDateStr());
  }

  function openForm(trip: Trip | null = null) {
    setEditing(trip);
    setFormOpen(true);
  }

  return (
    <div className="px-4 pt-4 md:px-8 xl:px-10 2xl:px-12 space-y-3">
      {isError && (
        <p className="text-sm text-red-500 text-center">
          Gagal memuat jadwal ({(error as Error)?.message ?? "error"}). Pastikan migrasi
          20261004_ngorder_jadwal.sql sudah dijalankan.
        </p>
      )}

      <JadwalKalender
        year={cursor.year}
        month={cursor.month}
        trips={trips}
        selectedDate={selectedDate}
        onSelectDate={(d) => setSelectedDate((prev) => (prev === d ? null : d))}
        onOpenTrip={setOpenId}
        onPrev={() => shiftMonth(-1)}
        onNext={() => shiftMonth(1)}
        onToday={goToday}
      />

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-editorial tracking-[0.08em] uppercase text-skin-text3">
          {selectedDate ? fmtTanggalRange(selectedDate, selectedDate) : "Jadwal bulan ini"}
        </p>
        <button
          type="button"
          onClick={() => openForm()}
          className="px-3 py-2 text-xs font-editorial tracking-[0.1em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition"
        >
          + Jadwal{selectedDate ? " di Tanggal Ini" : ""}
        </button>
      </div>

      {isLoading && <p className="text-sm text-skin-text4 py-6 text-center">Memuat...</p>}
      {!isLoading && !isError && shown.length === 0 && (
        <p className="text-sm text-skin-text4 py-6 text-center">
          {selectedDate ? "Tidak ada jadwal di tanggal ini." : "Belum ada jadwal di bulan ini."}
        </p>
      )}
      {shown.length > 0 && (
        <div className="divide-y divide-skin-bdr-lt border border-skin-bdr-lt bg-skin-card xl:divide-y-0 xl:border-0 xl:bg-transparent xl:grid xl:grid-cols-2 2xl:grid-cols-3 xl:gap-3">
          {shown.map((t) => (
            <TripCard key={t.id} trip={t} onOpen={setOpenId} />
          ))}
        </div>
      )}

      {formOpen && (
        <TripFormModal
          initial={editing}
          daerahOptions={daerahOptions}
          defaultDate={selectedDate}
          onClose={() => setFormOpen(false)}
          onSaved={(row) => !editing && setOpenId(row.id)}
        />
      )}
      {openId && (
        <TripDetailModal
          tripId={openId}
          tokoList={tokoList}
          onClose={() => setOpenId(null)}
          onEdit={openForm}
          onOpen={setOpenId}
        />
      )}
    </div>
  );
}
