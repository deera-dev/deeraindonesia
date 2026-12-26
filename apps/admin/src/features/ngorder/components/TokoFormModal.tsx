import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { geocodeAddressMulti, type LatLng } from "@deera/shared/lib/geocode";
import { type FormEvent, useState } from "react";
import {
  buildGeocodeQueries,
  useCreateTokoMutation,
  useSetTokoLocationMutation,
  useUpdateTokoMutation,
} from "../hooks";
import type { Kesan, StatusApproach, Toko } from "../schema";
import TokoPinPicker from "./TokoPinPicker";

export default function TokoFormModal({
  initial = null,
  daerahOptions = [],
  onClose,
  onSaved,
}: {
  initial?: Toko | null;
  daerahOptions?: string[];
  onClose: () => void;
  onSaved?: (row: Toko) => void;
}) {
  useBackButtonClose(true, onClose);
  const [nama, setNama] = useState(initial?.nama ?? "");
  const [alamat, setAlamat] = useState(initial?.alamat ?? "");
  const [daerah, setDaerah] = useState(initial?.daerah ?? "");
  const [mediaSosial, setMediaSosial] = useState(initial?.media_sosial ?? "");
  const [kontakNama, setKontakNama] = useState(initial?.kontak_nama ?? "");
  const [noHp, setNoHp] = useState(initial?.no_hp ?? "");
  const [statusApproach, setStatusApproach] = useState<StatusApproach>(
    initial?.status_approach ?? "belum",
  );
  const [kesan, setKesan] = useState<Kesan | "">(initial?.kesan ?? "");
  const [catatan, setCatatan] = useState(initial?.catatan ?? "");
  const [error, setError] = useState("");
  const hasInitialPin = initial?.lat != null && initial?.lng != null;
  const [pin, setPin] = useState<LatLng | null>(
    hasInitialPin ? { lat: initial.lat!, lng: initial.lng! } : null,
  );
  const [pinChanged, setPinChanged] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);

  const createMutation = useCreateTokoMutation();
  const updateMutation = useUpdateTokoMutation();
  const locationMutation = useSetTokoLocationMutation();
  const saving = createMutation.isPending || updateMutation.isPending || locationMutation.isPending;

  function handlePinChange(loc: LatLng, label?: string) {
    setPin(loc);
    setPinChanged(true);
    if (label && !alamat.trim()) setAlamat(label);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!nama.trim()) {
      setError("Nama toko wajib diisi.");
      return;
    }
    setError("");
    try {
      const patch = {
        nama,
        alamat,
        daerah,
        media_sosial: mediaSosial,
        kontak_nama: kontakNama,
        no_hp: noHp,
        status_approach: statusApproach,
        kesan,
        catatan,
      };
      const row = initial
        ? await updateMutation.mutateAsync({ id: initial.id, patch })
        : await createMutation.mutateAsync(patch);
      if (pin && pinChanged) {
        await locationMutation.mutateAsync({
          id: row.id,
          lat: pin.lat,
          lng: pin.lng,
          source: "manual",
        });
      } else if (!pin && row.lat == null && alamat.trim()) {
        try {
          const loc = await geocodeAddressMulti(buildGeocodeQueries({ ...row, alamat, daerah }));
          if (loc) {
            await locationMutation.mutateAsync({
              id: row.id,
              lat: loc.lat,
              lng: loc.lng,
              source: "auto",
            });
          }
        } catch {}
      }
      onSaved?.(row);
      onClose();
    } catch (err) {
      setError(friendlyError("menyimpan toko", err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={saving ? undefined : onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative bg-aurum-surface w-full max-w-md h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl"
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <h2 className="font-body text-sm text-aurum-text">
            {initial ? "Edit Toko" : "Tambah Toko"}
          </h2>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            disabled={saving}
            className="text-aurum-text-muted hover:text-aurum-text text-2xl w-8 h-8 flex items-center justify-center disabled:opacity-40"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div>
            <label className="block text-xs font-body text-aurum-text-muted mb-1">
              Nama Toko *
            </label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Mis. UD Putra Toserba"
              className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-body text-aurum-text-muted mb-1">Daerah</label>
              <input
                type="text"
                list="toko-daerah-options"
                value={daerah}
                onChange={(e) => setDaerah(e.target.value)}
                placeholder="Mis. Sidoarjo"
                className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
              />
              <datalist id="toko-daerah-options">
                {daerahOptions.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-body text-aurum-text-muted mb-1">No. HP</label>
              <input
                type="text"
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-body text-aurum-text-muted mb-1">Alamat</label>
            <textarea
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              rows={2}
              className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-body text-aurum-text-muted">
                Titik di Peta {pin ? "· sudah ditandai" : ""}
              </label>
              <button
                type="button"
                onClick={() => setPinOpen((v) => !v)}
                className="text-xs font-body text-aurum-accent underline"
              >
                {pinOpen ? "Tutup" : pin ? "Ubah" : "Tandai"}
              </button>
            </div>
            {pinOpen && <TokoPinPicker value={pin} onChange={handlePinChange} />}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-body text-aurum-text-muted mb-1">
                Nama Kontak
              </label>
              <input
                type="text"
                value={kontakNama}
                onChange={(e) => setKontakNama(e.target.value)}
                className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
              />
            </div>
            <div>
              <label className="block text-xs font-body text-aurum-text-muted mb-1">
                Media Sosial
              </label>
              <input
                type="text"
                value={mediaSosial}
                onChange={(e) => setMediaSosial(e.target.value)}
                placeholder="Mis. IG @namatoko, TikTok @namatoko"
                className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-body text-aurum-text-muted mb-1">
              Sudah didatangi?
            </label>
            <div className="flex border border-aurum-border overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setStatusApproach("belum");
                  setKesan("");
                }}
                className={`flex-1 py-2.5 text-sm font-medium transition ${
                  statusApproach === "belum"
                    ? "bg-aurum-text-muted text-aurum-bg"
                    : "bg-aurum-bg text-aurum-text"
                }`}
              >
                Belum didatangi
              </button>
              <button
                type="button"
                onClick={() => setStatusApproach("sudah")}
                className={`flex-1 py-2.5 text-sm font-medium transition border-l border-aurum-border ${
                  statusApproach === "sudah"
                    ? "bg-aurum-accent text-aurum-on-accent"
                    : "bg-aurum-bg text-aurum-text"
                }`}
              >
                Sudah didatangi
              </button>
            </div>
          </div>

          {statusApproach === "sudah" && (
            <div>
              <label className="block text-xs font-body text-aurum-text-muted mb-1">
                Kesan Mereka
              </label>
              <div className="flex border border-aurum-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setKesan("")}
                  className={`flex-1 py-2.5 text-xs font-medium transition ${
                    !kesan ? "bg-aurum-text-muted text-aurum-bg" : "bg-aurum-bg text-aurum-text"
                  }`}
                >
                  Belum Tahu
                </button>
                <button
                  type="button"
                  onClick={() => setKesan("tertarik")}
                  className={`flex-1 py-2.5 text-xs font-medium transition border-l border-aurum-border ${
                    kesan === "tertarik" ? "bg-green-600 text-white" : "bg-aurum-bg text-aurum-text"
                  }`}
                >
                  Tertarik
                </button>
                <button
                  type="button"
                  onClick={() => setKesan("belum_tertarik")}
                  className={`flex-1 py-2.5 text-xs font-medium transition border-l border-aurum-border ${
                    kesan === "belum_tertarik"
                      ? "bg-red-500 text-white"
                      : "bg-aurum-bg text-aurum-text"
                  }`}
                >
                  Belum Tertarik
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-body text-aurum-text-muted mb-1">Catatan</label>
            <textarea
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              rows={3}
              className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition resize-none"
              placeholder="Mis. jam buka, preferensi model, kesan detail kunjungan, dll (opsional)"
            />
          </div>
          {error && <p className="text-xs text-red-500 font-body">{error}</p>}
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex-1 py-3 font-body text-sm border-2 border-aurum-border text-aurum-text transition disabled:opacity-40"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-3 font-body text-sm text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-40"
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
    </div>
  );
}
