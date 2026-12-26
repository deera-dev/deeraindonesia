import type { Product } from "@deera/shared/features/products/schema";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useMemo, useState } from "react";
import type { ItemStatus, SampelKirimanItem } from "../schema";

const STATUS_TAG: Record<ItemStatus, string> = {
  dipilih: "Dipilih",
  tidak_dipilih: "Tidak Dipilih",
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
      (p) => p.kode.toLowerCase().includes(q) || (p.nama ?? "").toLowerCase().includes(q),
    );
  }, [products, search]);

  function toggle(kode: string, disabled: boolean) {
    if (disabled) return;
    const next = new Set(selectedKodes);
    if (next.has(kode)) next.delete(kode);
    else next.add(kode);
    onChange(next);
  }

  return (
    <div className="-mx-5">
      <div className="sticky -top-5 z-10 bg-aurum-surface px-5 pt-3 pb-2 space-y-2 border-b border-aurum-border">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kode atau nama produk..."
          aria-label="Cari produk"
          className="w-full h-11 rounded-lg bg-aurum-bg border border-aurum-border px-3 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition"
        />
        <p className="text-xs text-aurum-text-muted font-body">
          {selectedKodes.size} produk dipilih
        </p>
      </div>
      <div className="divide-y divide-aurum-border">
        {filtered.map((p) => {
          const isSelected = selectedKodes.has(p.kode);
          const existingStatus = statusByKode?.get(p.kode)?.status;
          const disabled = existingStatus === "pending";
          return (
            <button
              key={p.kode}
              type="button"
              onClick={() => toggle(p.kode, disabled)}
              disabled={disabled}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition ${
                disabled
                  ? "opacity-40 cursor-not-allowed"
                  : isSelected
                    ? "bg-aurum-accent/10"
                    : "hover:bg-aurum-bg"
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
              {existingStatus && (
                <span className="flex-shrink-0 text-xs font-body text-aurum-text-muted">
                  {STATUS_TAG[existingStatus]}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
