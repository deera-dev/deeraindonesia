import { choiceChipClass, FilterBar, PhotoGrid, PhotoTile } from "@deera/shared/components/aurum";
import type { usePilihPotongan } from "../hooks";
import type { JahitCardAvailable } from "../schema";
import { namaWarna } from "../utils";

function bySize(cards: JahitCardAvailable[]): string[] {
  const sizes = new Map<string, string[]>();
  for (const c of cards) {
    sizes.set(c.size, [...(sizes.get(c.size) ?? []), `${namaWarna(c.warna)} ${c.qty}`]);
  }
  return [...sizes].map(([size, list]) => `${size}: ${list.join(", ")}`);
}

/** Codes that have cut pieces, as photos. A tap takes the whole code. */
export default function PotonganPicker({
  potongan,
}: {
  potongan: ReturnType<typeof usePilihPotongan>;
}) {
  const { search, setSearch, choices, picked, toggle, photoOf, toggleHeld } = potongan;
  return (
    <div className="space-y-4">
      <div className="[&_input]:!bg-aurum-surface-raised">
        <FilterBar search={search} onSearch={setSearch} placeholder="Cari kode" />
      </div>
      {picked.map((p) => {
        const ready = p.cards.filter((c) => p.isSent(c));
        return (
          <div key={p.kode} className="p-3 rounded-2xl bg-aurum-surface-raised font-body text-sm">
            <p className="font-extrabold text-base tabular-nums">
              {p.kode}, {ready.reduce((n, c) => n + (Number(c.qty) || 0), 0)} pcs
            </p>
            {p.loading && <p className="text-aurum-text-muted">Ngecek potongan...</p>}
            {!p.loading && p.sendable.length === 0 && (
              <p className="font-semibold text-aurum-warning">
                Nggak ada potongan yang bisa dikirim.
              </p>
            )}
            {bySize(ready).map((line) => (
              <p key={line} className="font-semibold text-aurum-text-muted">
                {line}
              </p>
            ))}
            {p.received > 0 && (
              <p className="font-semibold text-aurum-text-muted">
                {p.received} pcs udah diterima tim sendiri, nggak ikut.
              </p>
            )}
            {p.held.map((h) => (
              <button
                key={h.nama}
                type="button"
                aria-pressed={h.isIncluded}
                onClick={() => toggleHeld(p.kode, h.nama)}
                className={`${choiceChipClass(h.isIncluded)} mt-2`}
              >
                {h.isIncluded
                  ? `${h.qty} pcs dari ${h.nama} ikut dikirim`
                  : `${h.qty} pcs lagi di ${h.nama}. Ikutin?`}
              </button>
            ))}
          </div>
        );
      })}
      <PhotoGrid>
        {choices.map((c) => {
          const on = picked.some((p) => p.kode === c.kode);
          return (
            <PhotoTile
              key={c.kode}
              photo={photoOf(c.kode)}
              title={c.kode}
              meta={c.note}
              label={on ? "Dipilih" : undefined}
              selected={on}
              pressed={on}
              openLabel={c.kode}
              onOpen={() => toggle(c.kode)}
            />
          );
        })}
      </PhotoGrid>
    </div>
  );
}
