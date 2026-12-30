import { FilterBar, PhotoGrid, PhotoTile } from "@deera/shared/components/aurum";
import type { Product } from "@deera/shared/features/products/schema";
import { useMemo, useState } from "react";
import type { ItemStatus, SampelKirimanItem } from "../schema";

const STATUS_TAG: Record<ItemStatus, string> = {
  dipilih: "Diambil",
  tidak_dipilih: "Tidak diambil",
  pending: "Menunggu",
};

export default function SampelProductPicker({
  products,
  statusByKode,
  selectedKodes,
  onChange,
}: {
  products: readonly Product[] | null | undefined;
  statusByKode?: Map<string, SampelKirimanItem>;
  selectedKodes: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products ?? [];
    return (products ?? []).filter(
      (p) => p.kode.toLowerCase().includes(q) || (p.bahan ?? "").toLowerCase().includes(q),
    );
  }, [products, search]);

  function toggle(kode: string) {
    const next = new Set(selectedKodes);
    if (next.has(kode)) next.delete(kode);
    else next.add(kode);
    onChange(next);
  }

  return (
    <div>
      <div className="sticky -top-5 z-10 -mx-5 px-5 py-2 mb-2 bg-aurum-surface">
        <FilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Cari kode atau bahan"
          words={[...(products ?? []).map((p) => p.kode), ...(products ?? []).map((p) => p.bahan)]}
        />
      </div>
      <PhotoGrid>
        {filtered.map((p) => {
          const isSelected = selectedKodes.has(p.kode);
          const existingStatus = statusByKode?.get(p.kode)?.status;
          const isWaiting = existingStatus === "pending";
          return (
            <PhotoTile
              key={p.kode}
              photo={p.image}
              title={p.kode}
              meta={existingStatus && STATUS_TAG[existingStatus]}
              count={isSelected && "✓"}
              selected={isSelected}
              pressed={isSelected}
              dimmed={isWaiting}
              onOpen={isWaiting ? undefined : () => toggle(p.kode)}
            />
          );
        })}
      </PhotoGrid>
    </div>
  );
}
