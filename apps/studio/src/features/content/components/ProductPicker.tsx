import { Check, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Input, Label } from "../../../shared/components/ui/Field";
import { type ProductOption, useProductSearch } from "../hooks";

export function ProductPicker({
  selected,
  onSelect,
}: {
  selected: ProductOption | null;
  onSelect: (product: ProductOption) => void;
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
      <Label htmlFor="new-post-product">Produk</Label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-faint" />
        <Input
          id="new-post-product"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Cari kode atau nama produk..."
          className="pl-9"
        />
      </div>
      <div className="mt-2 flex max-h-56 flex-col gap-1 overflow-y-auto">
        {error ? (
          <p className="text-xs text-danger">Gagal memuat produk. Coba lagi.</p>
        ) : loading ? (
          <p className="text-xs text-text-faint">Memuat produk...</p>
        ) : products.length === 0 ? (
          <p className="text-xs text-text-faint">Tidak ada produk yang cocok.</p>
        ) : (
          products.map((p) => {
            const active = selected?.kode === p.kode;
            return (
              <button
                key={p.kode}
                type="button"
                onClick={() => onSelect(p)}
                aria-pressed={active}
                className={`flex items-center gap-3 rounded-lg border px-2 py-1.5 text-left text-sm transition-colors ${
                  active
                    ? "border-gold bg-gold/[0.08] text-text"
                    : "border-border text-text-muted hover:border-border-strong"
                }`}
              >
                {p.image ? (
                  <img src={p.image} alt="" className="h-10 w-10 rounded object-cover" />
                ) : (
                  <span className="h-10 w-10 rounded bg-surface-2" />
                )}
                <span className="flex-1">
                  <span className="block font-medium text-text">{p.kode}</span>
                  <span className="block text-xs">{p.nama}</span>
                </span>
                {active && <Check className="h-4 w-4 text-gold" />}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
