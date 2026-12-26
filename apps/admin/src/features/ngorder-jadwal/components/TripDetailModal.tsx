import { Button, ConfirmDialog } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import type { Toko } from "../../ngorder/schema";
import {
  biayaPerKategori,
  buildTripShareText,
  duplicateTripPayload,
  fmtRp,
  fmtTanggalRange,
  summarizeTrip,
  TRIP_STATUS_LABEL,
  TRIP_STATUSES,
  useCreateTripMutation,
  useDeleteTripMutation,
  useToggleTripTokoVisitedMutation,
  useTripOpensQuery,
  useTripsQuery,
  useUpdateTokoMutation,
  useUpdateTripMutation,
} from "../hooks";
import type { Trip, TripStatus, UpdateTripPatch } from "../schema";
import TripBiayaSection from "./TripBiayaSection";
import TripSampelSection from "./TripSampelSection";
import TripTokoSection from "./TripTokoSection";

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-body font-semibold text-aurum-text">
        {title}
        {hint ? <span className="ml-2 font-normal text-aurum-text-muted">{hint}</span> : null}
      </h3>
      {children}
    </section>
  );
}

export default function TripDetailModal({
  tripId,
  tokoList,
  onClose,
  onEdit,
  onOpen,
}: {
  tripId: string;
  tokoList: Toko[];
  onClose: () => void;
  onEdit: (trip: Trip) => void;
  onOpen: (id: string) => void;
}) {
  const { data: trips = [] } = useTripsQuery();
  const updateMutation = useUpdateTripMutation();
  const createMutation = useCreateTripMutation();
  const deleteMutation = useDeleteTripMutation();
  const updateTokoMutation = useUpdateTokoMutation();
  const toggleVisitedMutation = useToggleTripTokoVisitedMutation();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const trip = trips.find((t) => t.id === tripId);
  const { data: opens = [] } = useTripOpensQuery(trip?.id);

  useBackButtonClose(!!trip, onClose);
  if (!trip) return null;

  const s = summarizeTrip(trip);
  const kategori = biayaPerKategori(trip.biaya);

  async function save(patch: UpdateTripPatch) {
    try {
      await updateMutation.mutateAsync({ id: trip!.id, patch });
    } catch (err) {
      toast.error(friendlyError("menyimpan jadwal", err));
    }
  }

  async function toggleVisited(tokoId: string) {
    try {
      await toggleVisitedMutation.mutateAsync({
        tripId: trip!.id,
        toko: trip!.toko ?? [],
        tokoId,
      });
    } catch (err) {
      toast.error(friendlyError("menyimpan jadwal", err));
    }
  }

  async function saveNoHp(tokoId: string, noHp: string) {
    try {
      await updateTokoMutation.mutateAsync({ id: tokoId, patch: { no_hp: noHp } });
      toast.success("Nomor toko disimpan.");
    } catch (err) {
      toast.error(friendlyError("menyimpan nomor toko", err));
      throw err;
    }
  }

  async function handleDuplicate() {
    try {
      const row = await createMutation.mutateAsync(duplicateTripPayload(trip!));
      toast.success("Jadwal disalin. Atur tanggalnya lewat tombol Ubah.");
      onOpen(row.id);
    } catch (err) {
      toast.error(friendlyError("menyalin jadwal", err));
    }
  }

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(trip!.id);
      onClose();
    } catch (err) {
      toast.error(friendlyError("menghapus jadwal", err));
    }
  }

  const stat = "flex-1 rounded-lg border border-aurum-border px-3 py-2";
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-start justify-between gap-2 px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl text-aurum-text truncate">{trip.nama}</h2>
            <p className="text-xs text-aurum-text-muted mt-0.5">
              {fmtTanggalRange(trip.tanggal_mulai, trip.tanggal_selesai)} · {s.hari} hari
            </p>
          </div>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-2xl w-8 h-8 flex-shrink-0"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <select
                aria-label="Status jadwal"
                value={trip.status}
                onChange={(e) => save({ status: e.target.value as TripStatus })}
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

          <Section title="Modal">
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
          </Section>

          <Section title="Toko" hint={`${s.dikunjungi}/${s.totalToko} dikunjungi`}>
            <TripTokoSection
              trip={trip}
              tokoList={tokoList}
              save={save}
              onToggleVisited={toggleVisited}
              opens={opens}
              onSaveNoHp={saveNoHp}
            />
          </Section>

          <Section
            title="Sampel"
            hint={s.sampelBawa > 0 ? `${s.sampelTerbagi}/${s.sampelBawa} terbagi` : ""}
          >
            <TripSampelSection trip={trip} save={save} />
          </Section>

          <Section title="Biaya">
            <TripBiayaSection trip={trip} save={save} />
          </Section>
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-3 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onEdit(trip)}>
            Ubah
          </Button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(buildTripShareText(trip))}`}
            target="_blank"
            rel="noreferrer"
            className="aurum-btn aurum-btn--outline aurum-btn--sm"
          >
            Bagikan ke WA
          </a>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDuplicate}
            loading={createMutation.isPending}
          >
            Salin Jadwal
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            onClick={() => setConfirmDelete(true)}
          >
            Hapus
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title="Hapus jadwal ini?"
        message={`Jadwal ${trip.nama} beserta daftar toko, sampel dan biayanya akan dihapus.`}
        confirmLabel="Hapus Jadwal"
        danger
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
