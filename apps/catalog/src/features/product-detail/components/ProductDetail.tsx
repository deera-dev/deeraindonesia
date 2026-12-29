import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useProducts } from "../../../shared/products/hooks";
import type { Product } from "../../../shared/products/schema";
import { trackEvent } from "../../analytics";
import { FavoriteButton, useFavorites } from "../../favorites";
import {
  useBaruSet,
  useLimitedStokSet,
  useSoldOutSet,
  useTerlarisMap,
} from "../../product-catalog/hooks";
import { countSeriWarna } from "../../product-catalog/utils";
import { buildProductMedia } from "../media";
import ColorSection from "./ColorSection";
import DetailActions from "./DetailActions";
import MoreModels from "./MoreModels";
import PhotoLightbox from "./PhotoLightbox";
import ProductGallery from "./ProductGallery";
import SizeTable from "./SizeTable";
import StatusBadges from "./StatusBadges";

export default function ProductDetail({ product }: { product: Product }) {
  const { kode } = product;
  const { products } = useProducts();
  const soldOutSet = useSoldOutSet();
  const limitedStokSet = useLimitedStokSet();
  const baruSet = useBaruSet();
  const terlarisMap = useTerlarisMap();
  const { favoriteKodes, toggle } = useFavorites();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedWarna, setSelectedWarna] = useState<string | null>(null);

  useEffect(() => {
    trackEvent("view_product", { kode });
  }, [kode]);

  const gallery = buildProductMedia(product, selectedWarna);
  const { media, photoCount, seriWarnaIndex } = gallery;
  const warnaCount = countSeriWarna(product);
  const favorites = (products ?? []).filter((p) => favoriteKodes.has(p.kode)).map((p) => p.kode);

  function pickWarna(warna: string) {
    setSelectedWarna(warna);
    setActiveIndex(0);
  }

  function openSeriWarna() {
    setActiveIndex(seriWarnaIndex);
    setLightboxIndex(seriWarnaIndex);
  }

  function navigateLightbox(delta: number) {
    setLightboxIndex((i) => (i !== null && media[i + delta] ? i + delta : i));
  }

  return (
    <main className="min-h-dvh bg-aurum-bg text-aurum-text lg:grid lg:grid-cols-[380px_1fr] xl:grid-cols-[440px_1fr]">
      <ProductGallery
        media={media}
        photoCount={photoCount}
        seriWarnaIndex={seriWarnaIndex}
        activeIndex={activeIndex}
        onSelect={setActiveIndex}
        onZoom={setLightboxIndex}
        ambientPhoto={product.image}
        badges={
          <StatusBadges
            terlarisPeriode={terlarisMap.get(kode) ?? null}
            baru={baruSet.has(kode)}
            soldOut={soldOutSet.has(kode)}
            limited={limitedStokSet.has(kode)}
          />
        }
        star={
          <FavoriteButton onPhoto active={favoriteKodes.has(kode)} onToggle={() => toggle(kode)} />
        }
      />

      <aside className="flex flex-col lg:order-first lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-r lg:border-aurum-border">
        <div className="flex-1 px-4 pt-3 pb-5 space-y-5 sm:px-8 lg:px-12 lg:pt-10 xl:px-16">
          <Link
            to="/catalog"
            className="hidden lg:inline-flex items-center min-h-11 font-body text-sm font-bold text-aurum-text-muted hover:text-aurum-text transition"
          >
            ← Katalog
          </Link>

          <div className="flex flex-wrap items-baseline justify-between gap-x-3 lg:block">
            <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight lg:text-4xl">
              {kode}
            </h1>
            {product.bahan && (
              <p className="font-body text-base font-semibold text-aurum-text-muted">
                {product.bahan}
              </p>
            )}
          </div>

          <ColorSection
            product={product}
            colors={gallery}
            onPick={pickWarna}
            onOpenSeriWarna={openSeriWarna}
          />

          <SizeTable variants={product.variants ?? []} />

          <div className="px-4 py-3 rounded-[22px] bg-aurum-surface font-body">
            <p className="text-base font-extrabold">Khusus Grosir · Per Seri</p>
            <p className="mt-0.5 text-sm font-semibold text-aurum-text-muted">
              {warnaCount > 1
                ? `1 seri berisi semua ${warnaCount} warna. `
                : "Pembelian per seri. "}
              Mohon maaf, belum melayani pembelian satuan.
            </p>
          </div>

          <MoreModels products={products} kode={kode} />
        </div>

        <DetailActions product={product} favoriteKodes={favorites} />
      </aside>

      <PhotoLightbox
        media={media}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={navigateLightbox}
      />
    </main>
  );
}
