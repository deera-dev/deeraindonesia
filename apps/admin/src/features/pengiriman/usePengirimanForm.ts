import { localDateStr } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import type { Pelanggan } from "../pelanggan/schema";
import { useCreatePengiriman, useUpdatePengiriman } from "./hooks";
import type { Pengiriman } from "./schema";
import { PENGIRIM_NAMES, type PengirimMode, type Receiver, resolvePengirimMode } from "./utils";

const upper = (v: string | null | undefined) => (v ?? "").toUpperCase();

export function usePengirimanForm({
  initialData,
  prefillPelanggan,
  onSaved,
}: {
  initialData?: Pengiriman | null;
  prefillPelanggan?: Pelanggan | null;
  onSaved: (pengiriman: Pengiriman) => void;
}) {
  const createPengiriman = useCreatePengiriman();
  const updatePengiriman = useUpdatePengiriman();

  const [tanggal, setTanggal] = useState(initialData?.tanggal ?? localDateStr());
  const [namaPenerima, setNamaPenerima] = useState(
    initialData?.nama_penerima ?? upper(prefillPelanggan?.nama),
  );
  const [noTelpPenerima, setNoTelpPenerima] = useState(
    initialData?.no_telp_penerima ?? upper(prefillPelanggan?.no_hp),
  );
  const [alamat, setAlamat] = useState(initialData?.alamat ?? upper(prefillPelanggan?.alamat));
  const [pelangganId, setPelangganId] = useState<string | null>(
    initialData?.pelanggan_id ?? prefillPelanggan?.id ?? null,
  );
  const [jumlahKarung, setJumlahKarung] = useState<number | null>(
    initialData?.jumlah_karung || null,
  );
  const [isiKarung, setIsiKarung] = useState(initialData?.isi_karung ?? "");
  const [namaEkspedisi, setNamaEkspedisi] = useState(
    initialData?.nama_ekspedisi ?? upper(prefillPelanggan?.ekspedisi_biasa),
  );
  const [filledEkspedisi, setFilledEkspedisi] = useState(upper(prefillPelanggan?.ekspedisi_biasa));
  const [pengirimMode, setPengirimMode] = useState<PengirimMode>(() =>
    initialData ? resolvePengirimMode(initialData.nama_pengirim ?? "") : "DEERA",
  );
  const [pengirimManual, setPengirimManual] = useState(() => {
    const np = initialData?.nama_pengirim ?? "";
    return resolvePengirimMode(np) === "MANUAL" ? np : "";
  });
  const namaPengirim = pengirimMode === "MANUAL" ? pengirimManual : PENGIRIM_NAMES[pengirimMode];
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function typePenerima(value: string) {
    setNamaPenerima(value.toUpperCase());
    setPelangganId(null);
  }

  function pickPenerima(p: Receiver) {
    setNamaPenerima(upper(p.nama));
    setNoTelpPenerima(upper(p.no_hp));
    setAlamat(upper(p.alamat));
    // Someone else's courier goes away with them; a typed one stays.
    if (!namaEkspedisi.trim() || namaEkspedisi === filledEkspedisi) {
      setNamaEkspedisi(upper(p.ekspedisi_biasa));
      setFilledEkspedisi(upper(p.ekspedisi_biasa));
    }
    setPelangganId(p.id);
  }

  async function submit() {
    setError("");
    if (!jumlahKarung) return setError("Isi dulu jumlah karungnya.");
    setSaving(true);
    try {
      const payload = {
        tanggal,
        namaPenerima,
        noTelpPenerima,
        alamat,
        pelangganId,
        jumlahKarung,
        isiKarung,
        namaEkspedisi,
        namaPengirim,
      };
      if (!initialData) {
        onSaved(await createPengiriman(payload));
        return;
      }
      await updatePengiriman(initialData, payload);
      onSaved({
        ...initialData,
        tanggal: payload.tanggal,
        nama_penerima: payload.namaPenerima,
        no_telp_penerima: payload.noTelpPenerima,
        alamat: payload.alamat,
        pelanggan_id: payload.pelangganId,
        jumlah_karung: payload.jumlahKarung,
        isi_karung: payload.isiKarung,
        nama_ekspedisi: payload.namaEkspedisi,
        nama_pengirim: payload.namaPengirim,
      });
    } catch (err: unknown) {
      setError(friendlyError("menyimpan pengiriman", err));
    } finally {
      setSaving(false);
    }
  }

  return {
    tanggal,
    setTanggal,
    namaPenerima,
    typePenerima,
    pickPenerima,
    noTelpPenerima,
    setNoTelpPenerima,
    alamat,
    setAlamat,
    pelangganId,
    jumlahKarung,
    setJumlahKarung,
    isiKarung,
    setIsiKarung,
    namaEkspedisi,
    setNamaEkspedisi,
    pengirimMode,
    setPengirimMode,
    pengirimManual,
    setPengirimManual,
    namaPengirim,
    saving,
    error,
    submit,
  };
}
