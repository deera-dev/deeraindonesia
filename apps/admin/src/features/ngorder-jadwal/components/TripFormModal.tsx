import { Button, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import {
  localDateStr,
  TRIP_STATUS_LABEL,
  TRIP_STATUSES,
  useCreateTripMutation,
  useUpdateTripMutation,
  validateTrip,
} from "../hooks";
import type { Trip, TripStatus } from "../schema";
import ChipInput from "./ChipInput";

const INPUT =
  "w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition";
const LABEL = "block text-sm font-body font-semibold text-aurum-text mb-1";

export default function TripFormModal({
  initial = null,
  daerahOptions = [],
  defaultDate = null,
  onClose,
  onSaved,
}: {
  initial?: Trip | null;
  daerahOptions?: string[];
  defaultDate?: string | null;
  onClose: () => void;
  onSaved?: (trip: Trip) => void;
}) {
  useBackButtonClose(true, onClose);
  const today = defaultDate ?? localDateStr();
  const [nama, setNama] = useState(initial?.nama ?? "");
  const [mulai, setMulai] = useState(initial?.tanggal_mulai ?? today);
  const [selesai, setSelesai] = useState(initial?.tanggal_selesai ?? today);
  const [daerah, setDaerah] = useState<string[]>(initial?.daerah ?? []);
  const [peserta, setPeserta] = useState<string[]>(initial?.peserta ?? []);
  const [modal, setModal] = useState(initial?.modal_awal ? String(initial.modal_awal) : "");
  const [status, setStatus] = useState<TripStatus>(initial?.status ?? "rencana");
  const [catatan, setCatatan] = useState(initial?.catatan ?? "");
  const [error, setError] = useState("");

  const createMutation = useCreateTripMutation();
  const updateMutation = useUpdateTripMutation();
  const saving = createMutation.isPending || updateMutation.isPending;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const input = {
      nama,
      tanggal_mulai: mulai,
      tanggal_selesai: selesai,
      daerah,
      peserta,
      modal_awal: Number(modal.replace(/\D/g, "")) || 0,
      status,
      catatan,
    };
    const problem = validateTrip(input);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    try {
      const row = initial
        ? await updateMutation.mutateAsync({ id: initial.id, patch: input })
        : await createMutation.mutateAsync(input);
      onSaved?.(row);
      onClose();
    } catch (err) {
      setError(friendlyError("menyimpan jadwal", err));
    }
  }

  return (
    <Modal
      open
      title={initial ? "Ubah Jadwal" : "Buat Jadwal"}
      onClose={() => {
        if (!saving) onClose();
      }}
      footer={
        <div className="flex gap-2 w-full">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="trip-form" className="flex-1" loading={saving}>
            Simpan Jadwal
          </Button>
        </div>
      }
    >
      <form id="trip-form" onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className={LABEL}>Nama Jadwal</label>
          <input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Mis. Ngorder Pantura Oktober"
            className={INPUT}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL}>Mulai</label>
            <input
              type="date"
              value={mulai}
              onChange={(e) => {
                setMulai(e.target.value);
                if (selesai < e.target.value) setSelesai(e.target.value);
              }}
              className={INPUT}
            />
          </div>
          <div>
            <label className={LABEL}>Selesai</label>
            <input
              type="date"
              value={selesai}
              min={mulai}
              onChange={(e) => setSelesai(e.target.value)}
              className={INPUT}
            />
          </div>
        </div>
        <div>
          <label className={LABEL}>Daerah Tujuan</label>
          <ChipInput
            value={daerah}
            onChange={setDaerah}
            options={daerahOptions}
            listId="jadwal-daerah-options"
            placeholder="Ketik daerah lalu Enter"
          />
        </div>
        <div>
          <label className={LABEL}>Yang Berangkat</label>
          <ChipInput value={peserta} onChange={setPeserta} placeholder="Ketik nama lalu Enter" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL}>Modal Awal (Rp)</label>
            <input
              inputMode="numeric"
              value={modal ? Number(modal.replace(/\D/g, "")).toLocaleString("id-ID") : ""}
              onChange={(e) => setModal(e.target.value)}
              placeholder="0"
              className={INPUT}
            />
          </div>
          <div>
            <label className={LABEL}>Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TripStatus)}
              className={INPUT}
            >
              {TRIP_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {TRIP_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={LABEL}>Catatan</label>
          <textarea
            value={catatan ?? ""}
            onChange={(e) => setCatatan(e.target.value)}
            rows={2}
            className={INPUT + " resize-none"}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-aurum-danger font-body">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
