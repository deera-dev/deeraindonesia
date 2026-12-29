import { ConfirmDialog, Modal, OverflowMenu, Tabs } from "@deera/shared/components/aurum";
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
import TripTokoSection from "./TripTokoSection";

export type TripTab = "toko" | "biaya" | "sampel" | "info";

export default function TripDetailModal({
  tripId,
  initialTab = "toko",
  tokoList,
  onClose,
  onEdit,
  onOpen,
}: {
  tripId: string;
  initialTab?: TripTab;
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
  const [tab, setTab] = useState<TripTab>(initialTab);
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
        compact
        size="wide"
        title={trip.nama}
        subtitle={`${fmtTanggalRange(trip.tanggal_mulai, trip.tanggal_selesai)} · ${s.hari} hari`}
        onClose={onClose}
      >
        <div className="flex items-center gap-1 -mx-3.5 pr-2 mb-2">
          <div className="flex-1 min-w-0 [&>div]:mx-2 [&>div]:bg-aurum-surface-raised">
            <Tabs<TripTab>
              label="Bagian jadwal"
              value={tab}
              onChange={setTab}
              tabs={[
                { value: "toko", label: `Toko ${s.dikunjungi}/${s.totalToko}` },
                { value: "biaya", label: "Biaya" },
                { value: "sampel", label: "Sampel" },
                { value: "info", label: "Info" },
              ]}
            />
          </div>
          <OverflowMenu
            label="Menu jadwal"
            items={[
              { key: "ubah", label: "Ubah", onClick: () => onEdit(trip) },
              {
                key: "bagikan",
                label: "Bagikan ke WA",
                onClick: () =>
                  window.open(
                    `https://wa.me/?text=${encodeURIComponent(buildTripShareText(trip))}`,
                    "_blank",
                    "noreferrer",
                  ),
              },
              { key: "salin", label: "Salin Jadwal", onClick: handleDuplicate },
              {
                key: "hapus",
                label: "Hapus",
                destructive: true,
                onClick: () => setConfirmDelete(true),
              },
            ]}
          />
        </div>

        {tab === "toko" && (
          <TripTokoSection
            trip={trip}
            tokoList={tokoList}
            save={save}
            onToggleVisited={toggleVisited}
            opens={opens}
            onSaveNoHp={saveNoHp}
          />
        )}
        {/* Stays mounted, so an expense typed halfway survives a look at another tab. */}
        <div hidden={tab !== "biaya"} className="space-y-4">
          <TripBudget trip={trip} />
          <TripBiayaSection key={trip.id} trip={trip} save={save} />
        </div>
        {tab === "sampel" && (
          <div className="space-y-2">
            {s.sampelBawa > 0 && (
              <p className="text-sm font-semibold text-aurum-text-muted">
                {s.sampelTerbagi} dari {s.sampelBawa} sudah terbagi
              </p>
            )}
            <TripSampelSection trip={trip} save={save} />
          </div>
        )}
        {tab === "info" && <TripInfo trip={trip} onStatus={(status) => save({ status })} />}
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
