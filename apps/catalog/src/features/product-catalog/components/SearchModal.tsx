import { Modal } from "@deera/shared/components/aurum";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import type { Product } from "../../../shared/products/schema";
import { filterProducts } from "../utils";

interface SearchModalProps {
  open: boolean;
  query: string;
  products: Product[] | null | undefined;
  soldOutSet: Set<string>;
  onSetQuery: (query: string) => void;
  onSelect: (kode: string) => void;
  onClose: () => void;
}

export default function SearchModal({
  open,
  query,
  products,
  soldOutSet,
  onSetQuery,
  onSelect,
  onClose,
}: SearchModalProps) {
  if (!open) return null;

  const results = filterProducts(products, query);

  return (
    <Modal open={open} title="Cari Produk" onClose={onClose}>
      <input
        autoFocus
        type="text"
        inputMode="search"
        value={query}
        onChange={(e) => onSetQuery(e.target.value)}
        placeholder="Cari kode atau nama produk..."
        aria-label="Cari kode atau nama produk"
        className="w-full h-11 px-3 mb-2 border border-aurum-border bg-aurum-bg font-body text-base text-aurum-text placeholder:text-aurum-text-muted outline-none focus:border-aurum-accent"
      />

      {query.trim() === "" && (
        <p className="py-10 text-center font-body text-aurum-text-muted text-sm">
          Ketik kode atau nama produk.
        </p>
      )}
      {query.trim() !== "" && results.length === 0 && (
        <p className="py-10 text-center font-body text-aurum-text-muted text-sm">
          Produk tidak ditemukan.
        </p>
      )}
      {results.map((p) => (
        <button
          key={p.kode}
          type="button"
          onClick={() => onSelect(p.kode)}
          className="flex items-center gap-4 w-full py-3 text-left border-b border-aurum-border hover:bg-aurum-surface-raised transition"
        >
          <img
            src={cldUrl(p.image, { width: 100 }) ?? undefined}
            alt=""
            aria-hidden
            className="w-12 h-14 object-cover flex-shrink-0 bg-aurum-surface-raised"
          />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-aurum-accent text-lg leading-none">
              {p.kode}
            </span>
            <span className="block mt-1 font-display text-aurum-text-muted text-base truncate">
              {p.nama}
            </span>
          </span>
          {soldOutSet?.has(p.kode) && (
            <span className="flex-shrink-0 font-body text-[10px] tracking-[0.15em] text-aurum-danger uppercase">
              Habis
            </span>
          )}
        </button>
      ))}
    </Modal>
  );
}
