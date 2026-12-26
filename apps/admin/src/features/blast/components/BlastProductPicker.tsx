import type { Product } from "@deera/shared/features/products/schema";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useMemo, useState } from "react";

export default function BlastProductPicker({
  products,
  selectedKodes,
  onChange,
}: {
  products: Product[] | null | undefined;
  selectedKodes: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products ?? [];
    return (products ?? []).filter(
      (p) => p.kode.toLowerCase().includes(q) || (p.nama ?? "").toLowerCase().includes(q),
    );
  }, [products, search]);

  function toggle(kode: string) {
    const next = new Set(selectedKodes);
    if (next.has(kode)) next.delete(kode);
    else next.add(kode);
    onChange(next);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-3 pb-2 space-y-2 flex-shrink-0">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kode atau nama produk"
          className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
        />
        <p className="text-xs text-aurum-text-muted font-body">
          {selectedKodes.size} produk dipilih
        </p>
      </div>
      <div className="flex-1 overflow-y-auto divide-y divide-aurum-border">
        {filtered.map((p) => {
          const isSelected = selectedKodes.has(p.kode);
          return (
            <button
              key={p.kode}
              type="button"
              onClick={() => toggle(p.kode)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition ${
                isSelected ? "bg-aurum-accent/10" : "hover:bg-aurum-bg"
              }`}
            >
              <span
                className={`flex-shrink-0 w-5 h-5 border-2 flex items-center justify-center text-xs font-bold ${
                  isSelected
                    ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                    : "border-aurum-border text-transparent"
                }`}
              >
                ✓
              </span>
              <span className="flex-shrink-0 w-10 h-10 bg-aurum-surface-raised overflow-hidden">
                {p.image ? (
                  <img
                    src={cldUrl(p.image, { width: 80 })}
                    alt={p.kode}
                    loading="lazy"
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <span className="w-full h-full flex items-center justify-center text-aurum-text-muted text-xs">
                    —
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-aurum-text truncate">
                  {p.kode}
                </span>
                <span className="block text-xs text-aurum-text-muted truncate">{p.nama}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
