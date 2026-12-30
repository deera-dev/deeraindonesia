import { Button, Input, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import type { LatLng } from "@deera/shared/lib/geocode";
import { type FormEvent, useState } from "react";
import type { Kesan, StatusApproach, Toko } from "../schema";
import ChoicePills, { type ChoiceOption, KESAN_OPTIONS } from "./ChoicePills";
import FormTextArea from "./FormTextArea";
import TokoPinPicker from "./TokoPinPicker";
import { useSimpanToko } from "./useSimpanToko";

const STATUS_APPROACH_OPTIONS: ChoiceOption<StatusApproach>[] = [
  { value: "belum", label: "Belum didatangi" },
  { value: "sudah", label: "Sudah didatangi" },
];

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
  const isWide = useWideScreen(TABLE_WIDTH);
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

  const { saving, simpan } = useSimpanToko(initial);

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
      const row = await simpan(patch, pin, pinChanged);
      onSaved?.(row);
      onClose();
    } catch (err) {
      setError(friendlyError("menyimpan toko", err));
    }
  }

  return (
    <Modal
      open
      size={isWide ? "wide" : "default"}
      title={initial ? "Ubah Toko" : "Tambah Toko"}
      onClose={() => {
        if (!saving) onClose();
      }}
      footer={
        <div className="flex gap-2 w-full">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="toko-form" className="flex-1" loading={saving}>
            Simpan Toko
          </Button>
        </div>
      }
    >
      <form
        id="toko-form"
        onSubmit={handleSubmit}
        className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:gap-y-4 lg:items-start"
      >
        <div className="space-y-4">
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
              type="text"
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

          <FormTextArea label="Alamat" value={alamat} onChange={setAlamat} rows={2} />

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
        </div>
        <div className="space-y-4">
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

          <FormTextArea
            label="Catatan (boleh kosong)"
            value={catatan}
            onChange={setCatatan}
            rows={3}
            placeholder="Mis. jam buka atau model yang disukai"
          />
        </div>
        {error && nama.trim() && (
          <p role="alert" className="lg:col-span-2 text-sm text-aurum-danger font-body">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
