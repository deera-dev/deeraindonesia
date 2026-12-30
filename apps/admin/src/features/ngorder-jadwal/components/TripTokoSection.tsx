import { fieldInputClass } from "@deera/shared/components/aurum";
import { useMemo, useState } from "react";
import type { Toko } from "../../ngorder/schema";
import { addTokoToTrip, groupTripToko, removeTokoFromTrip } from "../hooks";
import type { Trip, TripOpenRow, UpdateTripPatch } from "../schema";
import TripTokoRow from "./TripTokoRow";

export default function TripTokoSection({
  trip,
  tokoList,
  save,
  onToggleVisited,
  opens = [],
  onSaveNoHp,
}: {
  trip: Trip;
  tokoList: Toko[];
  save: (patch: UpdateTripPatch) => void;
  onToggleVisited: (tokoId: string) => void;
  opens?: TripOpenRow[];
  onSaveNoHp?: (tokoId: string, value: string) => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const list = trip.toko ?? [];

  const groups = useMemo(() => groupTripToko(trip.toko ?? [], tokoList), [trip.toko, tokoList]);
  const openByToko = useMemo(
    () => new Map((opens ?? []).map((o) => [String(o.toko_id), o])),
    [opens],
  );

  const { candidates, daerahPool } = useMemo(() => {
    const inTrip = new Set(list.map((t) => t.toko_id));
    const pool = (tokoList ?? []).filter((t) => !inTrip.has(t.id));
    const daerahSet = new Set((trip.daerah ?? []).map((d) => d.toLowerCase()));
    const byDaerah = daerahSet.size
      ? pool.filter((t) => daerahSet.has((t.daerah ?? "").toLowerCase()))
      : [];
    const q = search.trim().toLowerCase();
    const matched = q
      ? pool.filter((t) =>
          `${t.nama} ${t.alamat ?? ""} ${t.daerah ?? ""}`.toLowerCase().includes(q),
        )
      : byDaerah;
    return { candidates: matched.slice(0, 8), daerahPool: byDaerah };
  }, [tokoList, list, trip.daerah, search]);

  return (
    <div className="space-y-2 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
      <div className="space-y-2">
        {list.length === 0 && (
          <p className="text-sm text-aurum-text-muted">Belum ada toko di jadwal ini.</p>
        )}
        {groups.map((g) => {
          const open = !!opened[g.daerah];
          return (
            <section
              key={g.daerah}
              className="rounded-[22px] bg-aurum-surface-raised overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpened((c) => ({ ...c, [g.daerah]: !open }))}
                aria-expanded={open}
                className="w-full flex items-center justify-between gap-2 min-h-12 px-4 text-left"
              >
                <span className="text-base font-extrabold text-aurum-text">{g.daerah}</span>
                <span className="text-sm text-aurum-text-muted tabular-nums">
                  {g.dikunjungi}/{g.total} {open ? "▴" : "▾"}
                </span>
              </button>
              {open && (
                <div className="px-3 divide-y divide-aurum-border">
                  {g.items.map((t) => (
                    <TripTokoRow
                      key={t.toko_id}
                      trip={trip}
                      toko={t}
                      info={openByToko.get(String(t.toko_id))}
                      onToggle={() => onToggleVisited(t.toko_id)}
                      onRemove={() => save({ toko: removeTokoFromTrip(list, t.toko_id) })}
                      onSaveNoHp={onSaveNoHp}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div className="pt-2 border-t border-aurum-border space-y-2 lg:pt-0 lg:border-t-0">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari toko untuk ditambahkan"
          className={fieldInputClass}
        />
        {!search && daerahPool.length > 0 && (
          <button
            type="button"
            onClick={() => save({ toko: daerahPool.reduce(addTokoToTrip, list) })}
            className="min-h-11 text-sm font-bold text-aurum-accent underline"
          >
            + Semua toko di daerah tujuan ({daerahPool.length})
          </button>
        )}
        {candidates.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => save({ toko: addTokoToTrip(list, t) })}
            className="w-full flex items-center justify-between gap-2 min-h-12 px-4 py-2 rounded-2xl text-left border border-aurum-border hover:border-aurum-accent transition"
          >
            <span className="min-w-0">
              <span className="block text-sm text-aurum-text truncate">{t.nama}</span>
              <span className="block text-sm text-aurum-text-muted truncate">
                {t.daerah || t.alamat || ""}
              </span>
            </span>
            <span className="text-aurum-accent text-lg leading-none">+</span>
          </button>
        ))}
      </div>
    </div>
  );
}
