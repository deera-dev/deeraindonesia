import {
  Button,
  FilterBar,
  GroupLabel,
  PhotoGrid,
  PhotoTile,
} from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import { filterUngenerated, useUngeneratedProducts } from "../../history";
import { type ProductOption, useProductSearch } from "../hooks";

const FIRST_SHOWN = 9;
const FIRST_SHOWN_WIDE = 24;

export function ProductGrid({
  opening,
  onPick,
  onPickKode,
  onSample,
  onCancel,
}: {
  /** Code that is being looked up right now. */
  opening: string | null;
  onPick: (product: ProductOption) => void;
  onPickKode: (kode: string) => void;
  onSample: () => void;
  onCancel?: () => void;
}) {
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const { products, searching, error } = useProductSearch(search);
  const { products: ungenerated } = useUngeneratedProducts();
  const waiting = filterUngenerated(ungenerated, search);
  const wide = useWideScreen(TABLE_WIDTH);
  const shown = showAll ? waiting : waiting.slice(0, wide ? FIRST_SHOWN_WIDE : FIRST_SHOWN);
  const others = products.filter((p) => !waiting.some((w) => w.kode === p.kode));

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-3">
        <div className="lg:w-[420px]">
          <FilterBar
            search={search}
            onSearch={setSearch}
            placeholder="Cari kode atau bahan"
            words={[...waiting.map((p) => p.kode), ...products.map((p) => p.kode)]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-1">
          <Button variant="ghost" size="sm" onClick={onSample}>
            Sampel, belum ada kode
          </Button>
          {onCancel && (
            <Button variant="ghost" size="sm" onClick={onCancel}>
              Batal ganti
            </Button>
          )}
        </div>
      </div>

      {opening && (
        <p role="status" className="px-1 text-sm font-semibold text-aurum-text-muted">
          Membuka {opening}...
        </p>
      )}

      {shown.length > 0 && (
        <section aria-label="Belum punya foto">
          <GroupLabel aside={waiting.length}>Belum punya foto, tap buat mulai</GroupLabel>
          <PhotoGrid>
            {shown.map((p) => (
              <PhotoTile
                key={p.kode}
                photo={p.image}
                title={p.kode}
                onOpen={() => onPickKode(p.kode)}
              />
            ))}
          </PhotoGrid>
          {waiting.length > shown.length && (
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full lg:w-auto lg:min-w-[200px]"
              onClick={() => setShowAll(true)}
            >
              Lihat semua ({waiting.length})
            </Button>
          )}
        </section>
      )}

      {error ? (
        <p className="px-1 pt-3 text-sm text-aurum-danger">
          Daftar produk gagal dimuat. Coba muat ulang halaman.
        </p>
      ) : others.length > 0 ? (
        <section aria-label="Semua produk">
          <GroupLabel>{waiting.length > 0 ? "Produk lain" : "Semua produk"}</GroupLabel>
          <PhotoGrid>
            {others.map((p) => (
              <PhotoTile key={p.kode} photo={p.image} title={p.kode} onOpen={() => onPick(p)} />
            ))}
          </PhotoGrid>
        </section>
      ) : (
        waiting.length === 0 && (
          <p className="px-1 pt-3 text-sm text-aurum-text-muted">
            {searching ? "Mencari produk..." : "Produk tidak ditemukan."}
          </p>
        )
      )}
    </div>
  );
}
