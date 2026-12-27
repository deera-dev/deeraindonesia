import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Check, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Input, Label } from "../../../shared/components/ui/Field";
import { type ProductOption, useProductSearch } from "../hooks";

export function ProductPicker({
  selected,
  onSelect,
  inputId = "new-post-product",
  label = "Produk",
  selectedKodes,
}: {
  selected: ProductOption | null;
  onSelect: (product: ProductOption) => void;
  inputId?: string;
  label?: string;
  selectedKodes?: string[];
}) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const { products, loading, error } = useProductSearch(search);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(input), 300);
    return () => clearTimeout(timer);
  }, [input]);

  return (
    <div>
      <Label htmlFor={inputId}>{label}</Label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aurum-text-muted" />
        <Input
          id={inputId}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Cari kode atau nama produk..."
          className="pl-9"
        />
      </div>
      <div className="mt-2 flex max-h-56 flex-col gap-1 overflow-y-auto">
        {error ? (
          <p className="text-xs text-aurum-danger">Gagal memuat produk. Coba lagi.</p>
        ) : loading ? (
          <p className="text-xs text-aurum-text-muted">Memuat produk...</p>
        ) : products.length === 0 ? (
          <p className="text-xs text-aurum-text-muted">Tidak ada produk yang cocok.</p>
        ) : (
          products.map((p) => {
            const active = selectedKodes
              ? selectedKodes.includes(p.kode)
              : selected?.kode === p.kode;
            return (
              <button
                key={p.kode}
                type="button"
                onClick={() => onSelect(p)}
                aria-pressed={active}
                className={`flex min-h-12 items-center gap-3 rounded-[var(--radius-sm)] border-2 px-2 py-1.5 text-left text-sm transition-colors ${
                  active
                    ? "border-aurum-text bg-aurum-lime text-aurum-on-tile"
                    : "border-transparent bg-aurum-bg text-aurum-text-muted hover:border-aurum-border-strong"
                }`}
              >
                {p.image ? (
                  <img
                    src={cldUrl(p.image, { width: 80 })}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-10 w-10 rounded-[10px] object-cover"
                  />
                ) : (
                  <span className="h-10 w-10 rounded-[10px] bg-aurum-surface" />
                )}
                <span className="flex-1">
                  <span className="block font-bold">{p.kode}</span>
                  <span className="block text-xs opacity-75">{p.nama}</span>
                </span>
                {active && <Check className="h-4 w-4 text-aurum-accent" />}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
