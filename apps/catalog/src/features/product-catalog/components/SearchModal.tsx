import { Modal, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { LayoutGrid } from "lucide-react";
import type { Product } from "../../../shared/products/schema";
import { filterProducts, tileMeta } from "../utils";

interface SearchModalProps {
  open: boolean;
  query: string;
  products: Product[] | null | undefined;
  soldOutSet: Set<string>;
  onSetQuery: (query: string) => void;
  onSelect: (kode: string) => void;
  onOpenDetail: (kode: string) => void;
  onClose: () => void;
}

export default function SearchModal({
  open,
  query,
  products,
  soldOutSet,
  onSetQuery,
  onSelect,
  onOpenDetail,
  onClose,
}: SearchModalProps) {
  if (!open) return null;

  const results = filterProducts(products, query);

  return (
    <Modal open={open} title="Cari Produk" onClose={onClose} compact>
      <input
        autoFocus
        type="text"
        inputMode="search"
        value={query}
        onChange={(e) => onSetQuery(e.target.value)}
        placeholder="Cari kode atau bahan..."
        aria-label="Cari kode atau bahan"
        className="w-full h-12 px-5 mb-2 rounded-full border border-transparent bg-aurum-surface-raised font-body text-base text-aurum-text placeholder:text-aurum-text-muted outline-none focus:border-aurum-accent"
      />

      {query.trim() === "" && (
        <p className="py-10 text-center font-body text-aurum-text-muted text-sm">
          Ketik kode atau bahan.
        </p>
      )}
      {query.trim() !== "" && results.length === 0 && (
        <p className="py-10 text-center font-body text-aurum-text-muted text-sm">
          Produk tidak ditemukan.
        </p>
      )}
      {results.map((p) => (
        <PhotoRow
          key={p.kode}
          photo={p.image}
          title={p.kode}
          note={
            soldOutSet.has(p.kode) ? <span className="text-aurum-danger">Habis</span> : undefined
          }
          onOpen={() => onOpenDetail(p.kode)}
          openLabel={`Buka detail ${p.kode}`}
          className="!px-0"
          action={
            <button
              type="button"
              onClick={() => onSelect(p.kode)}
              aria-label={`Lihat ${p.kode} di katalog`}
              title="Lihat di katalog"
              className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-text-muted hover:text-aurum-text transition"
            >
              <LayoutGrid className="w-5 h-5" aria-hidden="true" />
            </button>
          }
        >
          {p.bahan && <RowMeta>{p.bahan}</RowMeta>}
          {tileMeta(p) && <RowMeta>{tileMeta(p)}</RowMeta>}
        </PhotoRow>
      ))}
    </Modal>
  );
}
