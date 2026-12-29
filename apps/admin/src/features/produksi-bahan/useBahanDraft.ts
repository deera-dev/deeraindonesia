import { localDateStr } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import type { BahanItemRow } from "./schema";
import { addFourMonths, type KnownBahan } from "./utils";

export interface DraftRow {
  id: number;
  nama_bahan: string;
  kode_bahan: string;
  satuan: string;
  jumlah: string;
  harga_satuan: string;
  foto_url: string;
}

const priceOf = (r: DraftRow) =>
  Math.round((Number(r.jumlah) || 0) * (Number(r.harga_satuan) || 0));

/** Fabrics entered in one go: they share the date, the due date and the note. */
export function useBahanDraft({
  satuan,
  action,
  onSave,
}: {
  satuan: string;
  /** Names the save in an error, e.g. "menyimpan pembelian bahan". */
  action: string;
  onSave: (payload: Partial<BahanItemRow>[]) => Promise<unknown>;
}) {
  const newRow = (): DraftRow => ({
    id: Math.random(),
    nama_bahan: "",
    kode_bahan: "",
    satuan,
    jumlah: "",
    harga_satuan: "",
    foto_url: "",
  });
  const [tanggal, setTanggalOnly] = useState(() => localDateStr());
  const [jatuhTempo, setJatuhTempo] = useState(() => addFourMonths(localDateStr()));
  const [catatan, setCatatan] = useState("");
  const [rows, setRows] = useState(() => [newRow()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const patch = (id: number, updates: Partial<DraftRow>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));

  async function save(shared: Partial<BahanItemRow>, problem?: string | false) {
    const valid = rows.filter((r) => r.nama_bahan.trim() && Number(r.jumlah) > 0);
    const missing =
      problem ||
      (valid.length === 0
        ? "Isi minimal 1 bahan dan jumlahnya."
        : !tanggal || !jatuhTempo
          ? "Isi tanggal dan jatuh temponya dulu."
          : "");
    setError(missing);
    if (missing) return;
    setSaving(true);
    try {
      await onSave(
        valid.map((r) => ({
          tanggal,
          ...shared,
          nama_bahan: r.nama_bahan.trim(),
          kode_bahan: r.kode_bahan.trim() || null,
          satuan: r.satuan,
          jumlah: Number(r.jumlah),
          harga_satuan: Number(r.harga_satuan) || 0,
          total_harga: priceOf(r),
          jatuh_tempo: jatuhTempo,
          catatan: catatan || null,
          foto_url: r.foto_url || null,
          status_bayar: "belum" as const,
        })),
      );
    } catch (e) {
      setError(friendlyError(action, e));
    } finally {
      setSaving(false);
    }
  }

  return {
    tanggal,
    setTanggal: (value: string) => {
      setTanggalOnly(value);
      if (value) setJatuhTempo(addFourMonths(value));
    },
    jatuhTempo,
    setJatuhTempo,
    catatan,
    setCatatan,
    rows,
    patch,
    pick: (id: number, b: KnownBahan, keepUnit: boolean) =>
      patch(id, {
        nama_bahan: b.nama_bahan,
        kode_bahan: b.kode_bahan,
        harga_satuan: b.harga > 0 ? String(Math.round(b.harga)) : "",
        ...(keepUnit ? {} : { satuan: b.satuan }),
      }),
    addRow: () => setRows((prev) => [...prev, newRow()]),
    removeRow: (id: number) => setRows((prev) => prev.filter((r) => r.id !== id)),
    priceOf,
    total: rows.reduce((n, r) => n + priceOf(r), 0),
    count: rows.filter((r) => r.nama_bahan.trim()).length,
    saving,
    error,
    save,
  };
}

export type BahanDraft = ReturnType<typeof useBahanDraft>;
