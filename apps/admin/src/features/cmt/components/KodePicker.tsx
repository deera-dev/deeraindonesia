import {
  Button,
  FilterBar,
  fieldLabelClass,
  PhotoGrid,
  PhotoThumb,
  PhotoTile,
} from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { useState } from "react";

const SHOWN = 9;

/** One product code, chosen from its photo. */
export default function KodePicker({
  value,
  onPick,
}: {
  value: string;
  onPick: (kode: string) => void;
}) {
  const { products } = useProducts();
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const chosen = products?.find((p) => p.kode === value);
  const found = (products ?? []).filter((p) => p.kode.toLowerCase().includes(q));

  if (chosen) {
    return (
      <div className="flex items-center gap-3">
        <PhotoThumb photo={chosen.image} />
        <span className="flex-1 font-body text-lg font-extrabold tabular-nums">{chosen.kode}</span>
        <Button variant="outline" size="sm" onClick={() => onPick("")}>
          Ganti kode
        </Button>
      </div>
    );
  }
  return (
    <div>
      <p className={fieldLabelClass}>Kode produk</p>
      <div className="mb-3 [&_input]:!bg-aurum-surface-raised">
        <FilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Cari kode"
          words={(products ?? []).map((p) => p.kode)}
        />
      </div>
      <PhotoGrid>
        {found.slice(0, SHOWN).map((p) => (
          <PhotoTile
            key={p.kode}
            photo={p.image}
            title={p.kode}
            meta="Pilih"
            openLabel={`Pilih ${p.kode}`}
            onOpen={() => onPick(p.kode)}
          />
        ))}
      </PhotoGrid>
      {found.length > SHOWN && (
        <p className="mt-2 font-body text-sm text-aurum-text-muted">
          Masih ada {found.length - SHOWN} kode lagi, cari pakai kodenya.
        </p>
      )}
      {found.length === 0 && (
        <p className="font-body text-sm text-aurum-text-muted">Kodenya nggak ketemu.</p>
      )}
    </div>
  );
}
