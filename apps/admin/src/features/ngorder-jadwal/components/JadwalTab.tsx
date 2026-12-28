import { Button, EmptyState, ErrorState } from "@deera/shared/components/aurum";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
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
  const { data: trips = [], isLoading, isError } = useTripsQuery();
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

  useSearchTarget("/penjualan/ngorder#jadwal", ({ open, create }) => {
    if (open) setOpenId(open);
    if (create) openForm();
  });

  return (
    <div className="px-4 pt-4 md:px-8 xl:px-10 2xl:px-12 space-y-3">
      {isError && (
        <ErrorState message="Jadwal gagal dimuat. Periksa internet lalu buka lagi halaman ini." />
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
        <p className="font-body text-sm font-semibold text-aurum-text">
          {selectedDate ? fmtTanggalRange(selectedDate, selectedDate) : "Jadwal bulan ini"}
        </p>
        <Button size="sm" onClick={() => openForm()}>
          + Buat Jadwal{selectedDate ? " di Tanggal Ini" : ""}
        </Button>
      </div>

      {isLoading && (
        <p className="font-body text-base text-aurum-text-muted py-6 text-center">
          Memuat jadwal...
        </p>
      )}
      {!isLoading && !isError && shown.length === 0 && (
        <EmptyState
          message={
            selectedDate ? "Tidak ada jadwal di tanggal ini." : "Belum ada jadwal di bulan ini."
          }
        />
      )}
      {shown.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-3">
          {shown.map((t) => (
            <TripCard key={t.id} trip={t} onOpen={setOpenId} />
          ))}
        </div>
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
      {formOpen && (
        <TripFormModal
          initial={editing}
          daerahOptions={daerahOptions}
          defaultDate={selectedDate}
          onClose={() => setFormOpen(false)}
          onSaved={(row) => !editing && setOpenId(row.id)}
        />
      )}
    </div>
  );
}
