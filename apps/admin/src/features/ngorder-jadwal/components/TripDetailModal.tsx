import { Button, ConfirmDialog, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import type { Toko } from "../../ngorder/schema";
import {
  buildTripShareText,
  duplicateTripPayload,
  fmtTanggalRange,
  summarizeTrip,
  useCreateTripMutation,
  useDeleteTripMutation,
  useToggleTripTokoVisitedMutation,
  useTripOpensQuery,
  useTripsQuery,
  useUpdateTokoMutation,
  useUpdateTripMutation,
} from "../hooks";
import type { Trip, UpdateTripPatch } from "../schema";
import TripBiayaSection from "./TripBiayaSection";
import TripBudget from "./TripBudget";
import TripInfo from "./TripInfo";
import TripSampelSection from "./TripSampelSection";
import Section from "./TripSection";
import TripTokoSection from "./TripTokoSection";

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

  return (
    <>
      <Modal
        open
        size="wide"
        title={trip.nama}
        onClose={onClose}
        footer={
          <div className="w-full flex flex-wrap items-center gap-2">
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
        }
      >
        <div className="space-y-5">
          <p className="text-sm text-aurum-text-muted">
            {fmtTanggalRange(trip.tanggal_mulai, trip.tanggal_selesai)} · {s.hari} hari
          </p>
          <TripInfo trip={trip} onStatus={(status) => save({ status })} />

          <Section title="Modal">
            <TripBudget trip={trip} />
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
      </Modal>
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
    </>
  );
}
