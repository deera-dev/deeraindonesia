import { Button, Input } from "@deera/shared/components/aurum";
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
import ChoicePills, { type ChoiceOption, KESAN_OPTIONS } from "./ChoicePills";
import TokoPinPicker from "./TokoPinPicker";

const STATUS_APPROACH_OPTIONS: ChoiceOption<StatusApproach>[] = [
  { value: "belum", label: "Belum didatangi", activeClass: "bg-aurum-text-muted text-aurum-bg" },
  { value: "sudah", label: "Sudah didatangi" },
];

function TextArea({
  label,
  value,
  onChange,
  rows,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows: number;
  placeholder?: string;
}) {
  const id = `toko-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <div className="aurum-field">
      <label className="aurum-field__label" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="aurum-field__input resize-none"
      />
    </div>
  );
}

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
          <h2 className="font-display text-xl text-aurum-text">
            {initial ? "Ubah Toko" : "Tambah Toko"}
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

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <Input
            label="Nama Toko"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Mis. UD Putra Toserba"
            error={error && !nama.trim() ? error : undefined}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Daerah"
              list="toko-daerah-options"
              value={daerah}
              onChange={(e) => setDaerah(e.target.value)}
              placeholder="Mis. Sidoarjo"
            />
            <Input
              label="No HP"
              type="tel"
              inputMode="tel"
              value={noHp}
              onChange={(e) => setNoHp(e.target.value)}
              placeholder="08xxxxxxxxxx"
            />
          </div>
          <datalist id="toko-daerah-options">
            {daerahOptions.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>

          <TextArea label="Alamat" value={alamat} onChange={setAlamat} rows={2} />

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-semibold font-body text-aurum-text">
                Titik di Peta {pin ? "· sudah ditandai" : ""}
              </span>
              <Button variant="ghost" size="sm" onClick={() => setPinOpen((v) => !v)}>
                {pinOpen ? "Tutup Peta" : pin ? "Ubah Titik" : "Tandai Titik"}
              </Button>
            </div>
            {pinOpen && <TokoPinPicker value={pin} onChange={handlePinChange} />}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Nama Kontak"
              value={kontakNama}
              onChange={(e) => setKontakNama(e.target.value)}
            />
            <Input
              label="Media Sosial"
              value={mediaSosial}
              onChange={(e) => setMediaSosial(e.target.value)}
              placeholder="Mis. IG @namatoko"
            />
          </div>

          <ChoicePills<StatusApproach>
            label="Sudah didatangi?"
            options={STATUS_APPROACH_OPTIONS}
            value={statusApproach}
            onChange={(v) => {
              setStatusApproach(v);
              if (v === "belum") setKesan("");
            }}
          />

          {statusApproach === "sudah" && (
            <ChoicePills<Kesan | "">
              label="Kesan mereka"
              options={KESAN_OPTIONS}
              value={kesan}
              onChange={setKesan}
            />
          )}

          <TextArea
            label="Catatan (boleh kosong)"
            value={catatan}
            onChange={setCatatan}
            rows={3}
            placeholder="Mis. jam buka atau model yang disukai"
          />
          {error && nama.trim() && (
            <p role="alert" className="text-sm text-aurum-danger font-body">
              {error}
            </p>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" className="flex-1" loading={saving}>
            Simpan Toko
          </Button>
        </div>
      </form>
    </div>
  );
}
