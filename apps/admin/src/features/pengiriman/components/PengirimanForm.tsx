import {
  Button,
  fieldInputClass,
  fieldLabelClass,
  Modal,
  NumberStepper,
} from "@deera/shared/components/aurum";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { byUse, matchWords } from "@deera/shared/lib/suggest";
import { useState } from "react";
import type { Pelanggan } from "../../pelanggan/schema";
import type { Pengiriman } from "../schema";
import { usePengirimanForm } from "../usePengirimanForm";
import { fmtDate } from "../utils";
import PenerimaField from "./PenerimaField";
import PengirimField from "./PengirimField";

export default function PengirimanForm({
  initialData,
  prefillPelanggan,
  previous = [],
  onClose,
  onSaved,
}: {
  initialData?: Pengiriman | null;
  prefillPelanggan?: Pelanggan | null;
  /** Shipments on the page, to offer what was typed before. */
  previous?: Pengiriman[];
  onClose: () => void;
  onSaved: (pengiriman: Pengiriman) => void;
}) {
  const f = usePengirimanForm({ initialData, prefillPelanggan, onSaved });
  const ekspedisiRef = useFieldPicks(
    matchWords(byUse(previous.map((p) => p.nama_ekspedisi?.toUpperCase())), f.namaEkspedisi),
  );
  const isiRef = useFieldPicks<HTMLTextAreaElement>(
    matchWords(byUse(previous.map((p) => p.isi_karung?.toUpperCase())), f.isiKarung ?? ""),
  );
  const wide = useWideScreen(TABLE_WIDTH);
  const [showRest, setShowRest] = useState(wide || !f.namaPengirim);
  // A receiver from the list already has a phone and address, a new one still needs them.
  const showContact = showRest || !f.pelangganId;
  const rest = [
    f.tanggal === localDateStr() ? "Hari ini" : fmtDate(f.tanggal),
    f.namaPengirim,
    ...(showContact ? [] : [f.noTelpPenerima || "tanpa no. telp", f.alamat || "tanpa alamat"]),
  ].filter(Boolean);

  return (
    <Modal
      open
      size={wide ? "wide" : "default"}
      compact
      closeOnBack
      title={initialData ? "Edit Pengiriman" : "Pengiriman Baru"}
      subtitle={initialData?.pengiriman_no}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            form="pengiriman-form"
            className="flex-1 lg:flex-none lg:ml-auto lg:min-w-[220px]"
            loading={f.saving}
          >
            Simpan
          </Button>
        </>
      }
    >
      <form
        id="pengiriman-form"
        onSubmit={(e) => {
          e.preventDefault();
          f.submit();
        }}
        className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6 lg:gap-y-4"
      >
        <PenerimaField
          value={f.namaPenerima}
          linked={!!f.pelangganId}
          previous={previous}
          onType={f.typePenerima}
          onPick={f.pickPenerima}
        />
        {showContact && (
          <>
            <label className="block">
              <span className={fieldLabelClass}>No. telp penerima</span>
              <input
                type="text"
                inputMode="tel"
                value={f.noTelpPenerima ?? ""}
                onChange={(e) => f.setNoTelpPenerima(e.target.value.toUpperCase())}
                className={fieldInputClass}
                placeholder="08xx-xxxx-xxxx"
              />
            </label>
            <label className="block">
              <span className={fieldLabelClass}>Alamat</span>
              <textarea
                value={f.alamat ?? ""}
                onChange={(e) => f.setAlamat(e.target.value.toUpperCase())}
                autoCapitalize="characters"
                className={`${fieldInputClass} py-3`}
                rows={2}
                placeholder="Alamat lengkap penerima (opsional)"
              />
            </label>
          </>
        )}
        <label className="block">
          <span className={fieldLabelClass}>Ekspedisi</span>
          <input
            ref={ekspedisiRef}
            type="text"
            value={f.namaEkspedisi}
            onChange={(e) => f.setNamaEkspedisi(e.target.value.toUpperCase())}
            className={fieldInputClass}
            placeholder="mis. JNE, J&T"
            required
          />
        </label>
        <div className="flex items-center justify-between gap-3">
          <span className="font-body text-base font-bold text-aurum-text">Jumlah karung</span>
          <NumberStepper
            label="karung"
            min={1}
            value={f.jumlahKarung}
            onChange={f.setJumlahKarung}
          />
        </div>
        <label className="block">
          <span className={fieldLabelClass}>Isi karung</span>
          <textarea
            ref={isiRef}
            value={f.isiKarung ?? ""}
            onChange={(e) => f.setIsiKarung(e.target.value.toUpperCase())}
            autoCapitalize="characters"
            className={`${fieldInputClass} py-3`}
            rows={2}
            placeholder="mis. Gamis dan mukena campur"
          />
        </label>

        {showRest ? (
          <>
            <label className="block">
              <span className={fieldLabelClass}>Tanggal</span>
              <input
                type="date"
                value={f.tanggal}
                onChange={(e) => f.setTanggal(e.target.value)}
                className={fieldInputClass}
                required
              />
            </label>
            <PengirimField
              mode={f.pengirimMode}
              onMode={f.setPengirimMode}
              manual={f.pengirimManual}
              onManual={f.setPengirimManual}
            />
          </>
        ) : (
          <button
            type="button"
            onClick={() => setShowRest(true)}
            className="lg:col-span-2 w-full min-h-14 px-4 py-2 flex items-center justify-between gap-3 rounded-2xl bg-aurum-surface-raised font-body text-left"
          >
            <span className="min-w-0 text-sm font-semibold text-aurum-text-muted break-words">
              {rest.join(", ")}
            </span>
            <span className="shrink-0 text-sm font-bold text-aurum-text underline underline-offset-4">
              Ubah
            </span>
          </button>
        )}
        {f.error && (
          <p
            role="alert"
            className="p-4 rounded-2xl bg-aurum-danger-soft font-body text-base text-aurum-danger lg:col-span-2"
          >
            {f.error}
          </p>
        )}
      </form>
    </Modal>
  );
}
