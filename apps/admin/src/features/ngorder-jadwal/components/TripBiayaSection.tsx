import { Button, ChoiceChips, fieldInputClass, NumberField } from "@deera/shared/components/aurum";
import { useState } from "react";
import {
  addBiaya,
  BIAYA_KATEGORI,
  BIAYA_LABEL,
  fmtRp,
  fmtTanggalRange,
  localDateStr,
  removeBiaya,
} from "../hooks";
import type { Trip, UpdateTripPatch } from "../schema";

export default function TripBiayaSection({
  trip,
  save,
}: {
  trip: Trip;
  save: (patch: UpdateTripPatch) => void;
}) {
  const [kategori, setKategori] = useState("bensin");
  const [jumlah, setJumlah] = useState("");
  const [catatan, setCatatan] = useState("");
  const [tanggal, setTanggal] = useState(() => {
    const t = localDateStr();
    return t >= trip.tanggal_mulai && t <= trip.tanggal_selesai ? t : trip.tanggal_mulai;
  });
  const list = trip.biaya ?? [];
  const sorted = [...list]
    .reverse()
    .sort((a, b) => (b.tanggal ?? "").localeCompare(a.tanggal ?? ""));
  const angka = Number(jumlah) || 0;

  function handleAdd() {
    if (angka <= 0) return;
    save({ biaya: addBiaya(list, { tanggal, kategori, jumlah: angka, catatan }) });
    setJumlah("");
    setCatatan("");
  }

  return (
    <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
      <div className="space-y-3">
        <ChoiceChips
          label="Biaya apa"
          options={BIAYA_KATEGORI.map((k) => ({ value: k.key, label: k.label }))}
          value={[kategori]}
          onToggle={setKategori}
        />
        <NumberField
          kind="money"
          aria-label="Jumlah"
          value={jumlah}
          onChange={setJumlah}
          placeholder="Jumlah (Rp)"
          className={fieldInputClass}
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            aria-label="Tanggal biaya"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className={fieldInputClass}
          />
          <input
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Catatan"
            aria-label="Catatan biaya"
            className={fieldInputClass}
          />
        </div>
        <Button variant="highlight" className="w-full" onClick={handleAdd} disabled={angka <= 0}>
          + Catat Biaya
        </Button>
      </div>

      <div className="space-y-3">
        {sorted.length === 0 && (
          <p className="text-sm text-aurum-text-muted">Belum ada biaya tercatat.</p>
        )}
        <div className="divide-y divide-aurum-border">
          {sorted.map((b) => (
            <div key={b.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-aurum-text">
                  {BIAYA_LABEL[b.kategori] ?? b.kategori}
                  {b.catatan ? <span className="text-aurum-text-muted"> · {b.catatan}</span> : null}
                </p>
                <p className="text-sm text-aurum-text-muted">
                  {fmtTanggalRange(b.tanggal, b.tanggal)}
                </p>
              </div>
              <span className="text-sm font-semibold text-aurum-text">{fmtRp(b.jumlah)}</span>
              <button
                type="button"
                onClick={() => save({ biaya: removeBiaya(list, b.id) })}
                aria-label={`Hapus biaya ${b.kategori}`}
                className="shrink-0 w-11 h-11 rounded-full text-aurum-text-muted hover:text-aurum-danger text-xl leading-none"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
