import { Button, EmptyState, ErrorState } from "@deera/shared/components/aurum";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useMemo, useState } from "react";
import type { Toko } from "../../ngorder/schema";
import {
  activeTrips,
  fmtTanggalRange,
  localDateStr,
  tripsInMonth,
  tripsOnDate,
  useTripsQuery,
} from "../hooks";
import type { Trip } from "../schema";
import JadwalKalender from "./JadwalKalender";
import RunningTripCard from "./RunningTripCard";
import TripCard from "./TripCard";
import TripDetailModal, { type TripTab } from "./TripDetailModal";
import TripFormModal from "./TripFormModal";

export default function JadwalTab({
  tokoList,
  daerahOptions,
}: {
  tokoList: Toko[];
  daerahOptions: string[];
}) {
  const { data: trips = [], isLoading, isError } = useTripsQuery();
  const isWide = useWideScreen();
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Trip | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [openTab, setOpenTab] = useState<TripTab>("toko");

  const pinned = useMemo(() => activeTrips(trips), [trips]);
  const shown = useMemo(
    () =>
      selectedDate
        ? tripsOnDate(trips, selectedDate)
        : tripsInMonth(trips, cursor.year, cursor.month).filter((t) => !pinned.includes(t)),
    [trips, pinned, selectedDate, cursor],
  );

  function openTrip(id: string, tab: TripTab = "toko") {
    setOpenTab(tab);
    setOpenId(id);
  }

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
    if (open) openTrip(open);
    if (create) openForm();
  });

  const running = pinned.map((t) => <RunningTripCard key={t.id} trip={t} onOpen={openTrip} />);
  const calendar = (
    <JadwalKalender
      year={cursor.year}
      month={cursor.month}
      trips={trips}
      selectedDate={selectedDate}
      onSelectDate={(d) => setSelectedDate((prev) => (prev === d ? null : d))}
      onOpenTrip={openTrip}
      onPrev={() => shiftMonth(-1)}
      onNext={() => shiftMonth(1)}
      onToday={goToday}
    />
  );
  const list = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="font-body text-base font-extrabold text-aurum-text">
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
            selectedDate
              ? "Tidak ada jadwal di tanggal ini."
              : pinned.length > 0
                ? "Tidak ada jadwal lain di bulan ini."
                : "Belum ada jadwal di bulan ini."
          }
        />
      )}
      {shown.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-1 gap-3">
          {shown.map((t) => (
            <TripCard key={t.id} trip={t} onOpen={openTrip} />
          ))}
        </div>
      )}
    </>
  );

  return (
    <div className="px-4 pt-4 md:px-8 xl:px-10 2xl:px-12 space-y-3">
      {isError && (
        <ErrorState message="Jadwal gagal dimuat. Periksa internet lalu buka lagi halaman ini." />
      )}

      {isWide ? (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] 2xl:grid-cols-[minmax(0,1fr)_480px] gap-6 items-start">
          {calendar}
          <div className="space-y-3">
            {running}
            {list}
          </div>
        </div>
      ) : (
        <>
          {running}
          {calendar}
          {list}
        </>
      )}

      {openId && (
        <TripDetailModal
          key={openId}
          tripId={openId}
          initialTab={openTab}
          tokoList={tokoList}
          onClose={() => setOpenId(null)}
          onEdit={openForm}
          onOpen={openTrip}
        />
      )}
      {formOpen && (
        <TripFormModal
          initial={editing}
          daerahOptions={daerahOptions}
          defaultDate={selectedDate}
          onClose={() => setFormOpen(false)}
          onSaved={(row) => !editing && openTrip(row.id)}
        />
      )}
    </div>
  );
}
