import { useMemo, useState } from "react";
import { useBahanOptions } from "../../produksi-hpp";
import type { BahanItemFoto } from "../schema";
import { chipCls } from "./chip";

const MAX_MATCHES = 8;

const keyOf = (b: { nama_bahan?: string; kode_bahan?: string | null }) =>
  `${(b.nama_bahan ?? "").trim().toLowerCase()}|${(b.kode_bahan ?? "").trim().toLowerCase()}`;

export default function BahanSearch({
  value,
  onChange,
}: {
  value: BahanItemFoto[];
  onChange: (next: BahanItemFoto[]) => void;
}) {
  const options = useBahanOptions();
  const [query, setQuery] = useState("");

  const distinct = useMemo(() => {
    const seen = new Map<string, BahanItemFoto>();
    for (const o of options) {
      const key = keyOf(o);
      if (!seen.has(key)) {
        seen.set(key, {
          nama_bahan: o.nama_bahan,
          kode_bahan: o.kode_bahan ?? null,
          satuan: o.satuan,
          foto: null,
        });
      }
    }
    return [...seen.values()];
  }, [options]);

  const q = query.trim().toLowerCase();
  const picked = new Set(value.map(keyOf));
  const matches = q
    ? distinct.filter((b) => !picked.has(keyOf(b)) && keyOf(b).includes(q)).slice(0, MAX_MATCHES)
    : [];

  return (
    <div>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2 mb-2" aria-label="Bahan dipilih">
          {value.map((b) => (
            <li key={keyOf(b)}>
              <button
                type="button"
                className={chipCls(true)}
                aria-label={`Lepas bahan ${b.nama_bahan}`}
                onClick={() => onChange(value.filter((v) => keyOf(v) !== keyOf(b)))}
              >
                {b.nama_bahan} ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={value.length ? "Tambah bahan lain" : "Cari nama atau kode bahan"}
        aria-label="Cari bahan"
        className="w-full h-12 px-4 rounded-2xl border border-aurum-border bg-aurum-surface-raised font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent"
      />
      {matches.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {matches.map((b) => (
            <button
              key={keyOf(b)}
              type="button"
              className={chipCls(false)}
              onClick={() => {
                onChange([...value, b]);
                setQuery("");
              }}
            >
              {b.nama_bahan}
              {b.kode_bahan ? (
                <span className="ml-1.5 font-semibold text-aurum-text-muted">{b.kode_bahan}</span>
              ) : null}
            </button>
          ))}
        </div>
      )}
      {q && matches.length === 0 && (
        <p className="mt-2 font-body text-sm text-aurum-text-muted">
          Bahannya belum ada. Catat dulu di halaman Bahan, atau simpan rencananya tanpa bahan.
        </p>
      )}
    </div>
  );
}
