import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { type FormEvent, useState } from "react";
import SosmedLinks from "../../../shared/components/SosmedLinks";
import { buildGmapsPlaceUrl, KUNJUNGAN_STATUS_LABEL, parseSosmed } from "../hooks";
import type { Kesan, KunjunganPatch, KunjunganStatus, Toko, TokoKunjungan } from "../schema";
import ChoicePills, { type ChoiceOption, KESAN_OPTIONS } from "./ChoicePills";
import FormTextArea from "./FormTextArea";

const STATUS_PILIHAN: ChoiceOption<KunjunganStatus>[] = [
  {
    value: "rencana",
    label: KUNJUNGAN_STATUS_LABEL.rencana,
    activeClass: "bg-aurum-surface-raised text-aurum-text border border-aurum-border",
  },
  {
    value: "berlangsung",
    label: KUNJUNGAN_STATUS_LABEL.berlangsung,
    activeClass: "bg-amber-500 text-white",
  },
  {
    value: "selesai",
    label: KUNJUNGAN_STATUS_LABEL.selesai,
    activeClass: "bg-green-600 text-white",
  },
  { value: "batal", label: KUNJUNGAN_STATUS_LABEL.batal, activeClass: "bg-red-500 text-white" },
];

export default function KunjunganModal({
  row,
  toko,
  onSave,
  saving,
  onClose,
}: {
  row: TokoKunjungan;
  toko: Toko;
  onSave: (row: TokoKunjungan, patch: KunjunganPatch) => Promise<unknown>;
  saving: boolean;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const [status, setStatus] = useState<KunjunganStatus>(
    row.status === "rencana" ? "berlangsung" : row.status,
  );
  const [hasil, setHasil] = useState(row.hasil ?? "");
  const [request, setRequest] = useState(row.request ?? "");
  const [kesan, setKesan] = useState<Kesan | "">(row.kesan ?? "");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      await onSave(row, { status, hasil, request, kesan });
      toast.success(`Catatan kunjungan ${toko.nama} tersimpan.`);
      onClose();
    } catch (err) {
      toast.error(friendlyError("menyimpan catatan kunjungan", err));
    }
  }

  const gmaps = buildGmapsPlaceUrl(toko);

  return (
    <Modal
      open
      title={toko.nama}
      onClose={onClose}
      footer={
        <div className="flex gap-2 w-full">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="kunjungan-form" className="flex-1" loading={saving}>
            Simpan Catatan
          </Button>
        </div>
      }
    >
      <form id="kunjungan-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <p className="text-sm text-aurum-text-muted">{toko.daerah || toko.alamat || "-"}</p>
          <SosmedLinks items={parseSosmed(toko.media_sosial, toko.nama)} className="mt-0.5">
            {gmaps && (
              <a
                href={gmaps}
                target="_blank"
                rel="noreferrer"
                className="text-aurum-accent hover:underline"
              >
                Google Maps
              </a>
            )}
          </SosmedLinks>
        </div>

        <ChoicePills<KunjunganStatus>
          label="Status kunjungan"
          options={STATUS_PILIHAN}
          value={status}
          onChange={setStatus}
        />

        <div>
          <ChoicePills<Kesan | "">
            label="Kesan toko"
            options={KESAN_OPTIONS}
            value={kesan}
            onChange={setKesan}
          />
          {status === "selesai" && (
            <p className="text-xs text-aurum-text-muted mt-1.5">
              Toko otomatis ditandai "Sudah didatangi" beserta kesannya.
            </p>
          )}
        </div>

        <FormTextArea
          label="Apa yang terjadi"
          rows={4}
          value={hasil}
          onChange={setHasil}
          placeholder="Mis. ketemu pemilik, lihat 5 sampel, minta dikirim katalog lewat WA"
        />

        <FormTextArea
          label="Permintaan toko"
          rows={3}
          value={request}
          onChange={setRequest}
          placeholder="Mis. minta warna maroon, ukuran jumbo, harga grosir minimal 1 seri"
        />

        {(row.dipilih_oleh_nama || row.diubah_oleh_nama) && (
          <p className="text-xs text-aurum-text-muted">
            {row.dipilih_oleh_nama ? `Dipilih oleh ${row.dipilih_oleh_nama}` : ""}
            {row.diubah_oleh_nama ? ` · terakhir diubah ${row.diubah_oleh_nama}` : ""}
          </p>
        )}
      </form>
    </Modal>
  );
}
