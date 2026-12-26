import { useProducts } from "@deera/shared/features/products/hooks";
import { useMemo, useState } from "react";
import { addSampelToTrip, changeSampelQty, removeSampelFromTrip } from "../hooks";
import type { Trip, UpdateTripPatch } from "../schema";

function Stepper({
  label,
  value,
  onDec,
  onInc,
}: {
  label: string;
  value: number;
  onDec: () => void;
  onInc: () => void;
}) {
  const btn =
    "w-7 h-7 border border-aurum-border text-aurum-text hover:border-aurum-accent leading-none";
  return (
    <span className="flex items-center gap-1.5 text-xs text-aurum-text-muted">
      {label}
      <button type="button" onClick={onDec} className={btn} aria-label={`Kurangi ${label}`}>
        −
      </button>
      <span className="w-6 text-center text-aurum-text font-semibold">{value}</span>
      <button type="button" onClick={onInc} className={btn} aria-label={`Tambah ${label}`}>
        +
      </button>
    </span>
  );
}

export default function TripSampelSection({
  trip,
  save,
}: {
  trip: Trip;
  save: (patch: UpdateTripPatch) => void;
}) {
  const { products = [] } = useProducts();
  const [search, setSearch] = useState("");
  const list = trip.sampel ?? [];

  const candidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const have = new Set(list.map((s) => s.kode));
    return (products ?? [])
      .filter((p) => !have.has(p.kode) && `${p.kode} ${p.nama ?? ""}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [products, list, search]);

  return (
    <div className="space-y-3">
      {list.length === 0 && <p className="text-xs text-aurum-text-muted">Belum ada sampel.</p>}
      {list.map((s) => (
        <div key={s.kode} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-aurum-text truncate">
              <span className="font-semibold">{s.kode}</span>
              {s.nama ? <span className="text-aurum-text-muted"> · {s.nama}</span> : null}
            </p>
            <button
              type="button"
              onClick={() => save({ sampel: removeSampelFromTrip(list, s.kode) })}
              aria-label={`Hapus sampel ${s.kode}`}
              className="text-aurum-text-muted hover:text-aurum-danger text-lg leading-none"
            >
              ×
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Stepper
              label="Bawa"
              value={s.qty}
              onDec={() => save({ sampel: changeSampelQty(list, s.kode, "qty", -1) })}
              onInc={() => save({ sampel: changeSampelQty(list, s.kode, "qty", 1) })}
            />
            <Stepper
              label="Terbagi"
              value={s.terbagi}
              onDec={() => save({ sampel: changeSampelQty(list, s.kode, "terbagi", -1) })}
              onInc={() => save({ sampel: changeSampelQty(list, s.kode, "terbagi", 1) })}
            />
          </div>
        </div>
      ))}

      <div className="pt-2 border-t border-aurum-border space-y-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kode / nama produk..."
          className="w-full bg-aurum-bg border border-aurum-border px-3 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
        />
        {candidates.map((p) => (
          <button
            key={p.kode}
            type="button"
            onClick={() => {
              save({ sampel: addSampelToTrip(list, { kode: p.kode, nama: p.nama }) });
              setSearch("");
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left border border-aurum-border hover:border-aurum-accent transition"
          >
            <span className="min-w-0 text-sm text-aurum-text truncate">
              <span className="font-semibold">{p.kode}</span> · {p.nama}
            </span>
            <span className="text-aurum-accent text-lg leading-none">+</span>
          </button>
        ))}
      </div>
    </div>
  );
}
