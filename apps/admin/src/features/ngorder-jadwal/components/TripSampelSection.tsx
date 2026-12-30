import { Button, fieldInputClass, PhotoRow } from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { addSampelToTrip, changeSampelQty, removeSampelFromTrip } from "../hooks";
import type { Trip, UpdateTripPatch } from "../schema";

const PACK_PAGE = "/stok/pasar";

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
    "w-11 h-11 rounded-full bg-aurum-surface-raised text-xl text-aurum-text hover:text-aurum-accent leading-none";
  return (
    <span className="flex items-center gap-1.5 text-sm text-aurum-text-muted">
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
  const { setTarget } = useSearchDialog();
  const navigate = useNavigate();

  function openPack() {
    setTarget({ page: PACK_PAGE, tab: "ngorder" });
    void navigate({ to: PACK_PAGE });
  }

  const photoByKode = useMemo(
    () => new Map((products ?? []).map((p) => [p.kode, p.image])),
    [products],
  );

  const candidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const have = new Set(list.map((s) => s.kode));
    return (products ?? [])
      .filter((p) => !have.has(p.kode) && `${p.kode} ${p.bahan ?? ""}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [products, list, search]);

  return (
    <div className="space-y-3">
      <Button variant="outline" className="w-full" onClick={openPack}>
        Pilihin barang bawaan dari Gudang
      </Button>
      {list.length === 0 && <p className="text-sm text-aurum-text-muted">Belum ada sampel.</p>}
      {list.map((s) => (
        <PhotoRow
          key={s.kode}
          compact
          photo={photoByKode.get(s.kode)}
          title={s.kode}
          action={
            <button
              type="button"
              onClick={() => save({ sampel: removeSampelFromTrip(list, s.kode) })}
              aria-label={`Hapus sampel ${s.kode}`}
              className="w-11 h-11 rounded-full text-aurum-text-muted hover:text-aurum-danger text-xl leading-none"
            >
              ×
            </button>
          }
          footer={
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2">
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
          }
        />
      ))}

      <div className="pt-2 border-t border-aurum-border space-y-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kode atau bahan..."
          className={fieldInputClass}
        />
        {candidates.map((p) => (
          <button
            key={p.kode}
            type="button"
            onClick={() => {
              save({ sampel: addSampelToTrip(list, p.kode) });
              setSearch("");
            }}
            className="w-full flex items-center justify-between gap-2 min-h-12 px-4 py-2 rounded-2xl text-left border border-aurum-border hover:border-aurum-accent transition"
          >
            <span className="min-w-0 text-sm text-aurum-text truncate">
              <span className="font-semibold">{p.kode}</span>
            </span>
            <span className="text-aurum-accent text-lg leading-none">+</span>
          </button>
        ))}
      </div>
    </div>
  );
}
