import {
  EmptyState,
  Modal,
  PhotoGrid,
  PhotoThumb,
  PhotoTile,
} from "@deera/shared/components/aurum";
import { useState } from "react";
import type { PosLocation, PosProduct, ProductVariant } from "../../../shared/types";
import type { CartItem } from "../schema";
import { sizeInfos } from "../utils";
import SizeLines from "./SizeLines";

interface ListProps {
  products: PosProduct[];
  cart: CartItem[];
  location: PosLocation;
  gabungan: boolean;
  onOpen: (product: PosProduct, variant: ProductVariant) => void;
  onAddSeri: (product: PosProduct, variant: ProductVariant) => void;
}

const piecesOf = (sizes: { pcs: number }[]) => sizes.reduce((s, i) => s + i.pcs, 0) || null;

export default function ProductList({
  showPhotos,
  loading,
  ...list
}: ListProps & { showPhotos: boolean; loading: boolean }) {
  if (loading) {
    return (
      <p className="py-20 text-center font-body text-base text-aurum-text-muted">
        Memuat produk...
      </p>
    );
  }
  if (!list.products.length) return <EmptyState message="Produk tidak ditemukan" />;
  return showPhotos ? <PhotoMode {...list} /> : <RowMode {...list} />;
}

function RowMode({ products, cart, location, gabungan, onOpen, onAddSeri }: ListProps) {
  return (
    <div className="grid gap-2 items-start grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))]">
      {products.map((product) => {
        const sizes = sizeInfos(product, cart, { location, gabungan });
        const first = sizes.find((s) => s.sellable)?.variant;
        const canOpen = !!first && !!product.warna?.length;
        const photo = <PhotoThumb photo={product.image} badge={piecesOf(sizes)} />;
        return (
          <article
            key={product.kode}
            className="flex items-start gap-3 p-2.5 rounded-[22px] bg-aurum-surface"
          >
            {canOpen ? (
              <button
                type="button"
                onClick={() => onOpen(product, first)}
                aria-label={`Buka ${product.kode}`}
                className="shrink-0"
              >
                {photo}
              </button>
            ) : (
              photo
            )}
            <div className="flex-1 min-w-0">
              <h3 className="font-body text-base font-extrabold leading-snug tabular-nums text-aurum-text break-words">
                {product.kode}
              </h3>
              <SizeLines
                product={product}
                sizes={sizes}
                onOpen={canOpen ? (v) => onOpen(product, v) : undefined}
                onAddSeri={(v) => onAddSeri(product, v)}
              />
            </div>
          </article>
        );
      })}
    </div>
  );
}

function PhotoMode({ products, cart, location, gabungan, onOpen, onAddSeri }: ListProps) {
  const [pickedKode, setPickedKode] = useState<string | null>(null);
  const picked = products.find((p) => p.kode === pickedKode);
  const scope = { location, gabungan };

  return (
    <>
      <PhotoGrid className="md:max-lg:!grid-cols-3">
        {products.map((product) => {
          const sizes = sizeInfos(product, cart, scope);
          const stok = sizes.reduce((s, i) => s + i.stok, 0);
          const first = sizes.find((s) => s.sellable)?.variant;
          return (
            <PhotoTile
              key={product.kode}
              photo={product.image}
              title={product.kode}
              meta={stok === 0 ? "Habis" : `${stok} pcs`}
              count={piecesOf(sizes)}
              dimmed={!first}
              openLabel={`Buka ${product.kode}`}
              onOpen={
                first &&
                (() =>
                  product.warna?.length ? onOpen(product, first) : setPickedKode(product.kode))
              }
            />
          );
        })}
      </PhotoGrid>
      <Modal
        open={!!picked}
        title={picked?.kode ?? ""}
        photo={picked?.image ?? null}
        compact
        closeOnBack
        onClose={() => setPickedKode(null)}
      >
        {picked && (
          <SizeLines
            product={picked}
            sizes={sizeInfos(picked, cart, scope)}
            onAddSeri={(v) => onAddSeri(picked, v)}
          />
        )}
      </Modal>
    </>
  );
}
