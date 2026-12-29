import { Button, ChoiceChips, Fold, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { type FormEvent, useState } from "react";
import SosmedLinks from "../../../shared/components/SosmedLinks";
import {
  buildGmapsPlaceUrl,
  KUNJUNGAN_STATUS_LABEL,
  OUTCOMES,
  type Outcome,
  outcomeOf,
  parseSosmed,
  withClosedNote,
} from "../hooks";
import type { Kesan, KunjunganPatch, KunjunganStatus, Toko, TokoKunjungan } from "../schema";
import { KESAN_OPTIONS } from "./ChoicePills";
import FormTextArea from "./FormTextArea";

const STATUSES: KunjunganStatus[] = ["rencana", "berlangsung", "selesai", "batal"];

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
  const [closed, setClosed] = useState(false);
  const [hasil, setHasil] = useState(row.hasil ?? "");
  const [request, setRequest] = useState(row.request ?? "");
  const [kesan, setKesan] = useState<Kesan | "">(row.kesan ?? "");
  const outcome = closed ? "tutup" : outcomeOf(status, kesan);

  function pick(o: Outcome) {
    setClosed(o.key === "tutup");
    setStatus(o.status);
    setKesan(o.kesan ?? row.kesan ?? "");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      await onSave(row, {
        status,
        hasil: closed ? withClosedNote(hasil) : hasil,
        request,
        kesan,
      });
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
      compact
      title={toko.nama}
      subtitle={toko.daerah || toko.alamat || undefined}
      onClose={onClose}
      footer={
        <Button
          type="submit"
          form="kunjungan-form"
          variant="highlight"
          className="w-full"
          loading={saving}
        >
          Simpan Catatan
        </Button>
      }
    >
      <form id="kunjungan-form" onSubmit={handleSubmit} className="space-y-4">
        <div role="group" aria-label="Hasil kunjungan" className="space-y-2">
          <p className="font-body text-base font-extrabold text-aurum-text">Gimana hasilnya?</p>
          {OUTCOMES.map((o) => {
            const on = outcome === o.key;
            return (
              <button
                key={o.key}
                type="button"
                aria-pressed={on}
                onClick={() => pick(o)}
                className={`w-full min-h-14 px-4 rounded-[18px] border-2 flex items-center justify-between gap-3 text-left font-body text-base font-extrabold text-aurum-text transition ${
                  on
                    ? "border-aurum-accent bg-aurum-accent-soft"
                    : "border-transparent bg-aurum-surface-raised"
                }`}
              >
                {o.label}
                {on && <span aria-hidden="true">✓</span>}
              </button>
            );
          })}
          <p className="text-sm text-aurum-text-muted">
            Akan dicatat sebagai: {KUNJUNGAN_STATUS_LABEL[status]}
            {status === "selesai" ? ", toko otomatis ditandai sudah didatangi." : "."}
          </p>
        </div>

        <FormTextArea
          label="Apa yang terjadi"
          rows={2}
          value={hasil}
          onChange={setHasil}
          placeholder="Boleh kosong. Mis. ketemu pemilik, lihat 5 sampel"
        />

        <Fold title="Permintaan toko" defaultOpen={!!row.request}>
          <FormTextArea
            label="Yang diminta"
            rows={2}
            value={request}
            onChange={setRequest}
            placeholder="Mis. minta warna maroon, ukuran jumbo"
          />
        </Fold>

        <Fold title="Status lain dan info toko">
          <div className="space-y-4">
            <ChoiceChips<KunjunganStatus>
              label="Status kunjungan"
              options={STATUSES.map((s) => ({ value: s, label: KUNJUNGAN_STATUS_LABEL[s] }))}
              value={[status]}
              onToggle={(s) => {
                setClosed(false);
                setStatus(s);
              }}
            />
            <ChoiceChips<Kesan | "belum">
              label="Kesan toko"
              options={KESAN_OPTIONS.map((k) => ({ value: k.value || "belum", label: k.label }))}
              value={[kesan || "belum"]}
              onToggle={(k) => setKesan(k === "belum" ? "" : k)}
            />
            <SosmedLinks
              items={parseSosmed(toko.media_sosial, toko.nama)}
              className="[&_a]:min-h-11 [&_a]:inline-flex [&_a]:items-center"
            >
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
        </Fold>

        {(row.dipilih_oleh_nama || row.diubah_oleh_nama) && (
          <p className="text-sm text-aurum-text-muted">
            {row.dipilih_oleh_nama ? `Dipilih oleh ${row.dipilih_oleh_nama}` : ""}
            {row.diubah_oleh_nama ? ` · terakhir diubah ${row.diubah_oleh_nama}` : ""}
          </p>
        )}
      </form>
    </Modal>
  );
}
