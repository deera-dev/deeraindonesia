import { FilterBar, PhotoGrid, PhotoTile } from "@deera/shared/components/aurum";
import { useEffect, useState } from "react";
import { type ProductOption, useProductSearch } from "../hooks";

/** Products as photos: a grid to pick one, or a single row when more can be picked. */
export function ProductPicker({
  onSelect,
  selectedKodes,
}: {
  onSelect: (product: ProductOption) => void;
  /** Pass the chosen codes to keep the picker open for more than one product. */
  selectedKodes?: string[];
}) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const { products, loading, error } = useProductSearch(search);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(input), 300);
    return () => clearTimeout(timer);
  }, [input]);

  const tiles = products.map((p) => {
    const active = selectedKodes?.includes(p.kode);
    return (
      <PhotoTile
        key={p.kode}
        photo={p.image}
        title={p.kode}
        pressed={active}
        selected={active}
        onOpen={() => onSelect(p)}
      />
    );
  });

  return (
    <div className="flex flex-col gap-2">
      <FilterBar
        search={input}
        onSearch={setInput}
        placeholder="Cari kode atau bahan"
        words={[...products.map((p) => p.kode)]}
      />
      {error ? (
        <p className="text-sm text-aurum-danger">Gagal memuat produk. Coba lagi.</p>
      ) : loading ? (
        <p className="text-sm text-aurum-text-muted">Memuat produk...</p>
      ) : products.length === 0 ? (
        <p className="text-sm text-aurum-text-muted">Tidak ada produk yang cocok.</p>
      ) : selectedKodes ? (
        <div className="flex gap-2 overflow-x-auto p-1 [&>*]:w-24 [&>*]:shrink-0">{tiles}</div>
      ) : (
        <PhotoGrid>{tiles}</PhotoGrid>
      )}
    </div>
  );
}
