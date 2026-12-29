import { PhotoGrid } from "@deera/shared/components/aurum";
import { useEffect } from "react";
import ProductTile from "../../../shared/components/ProductTile";
import type { Product } from "../../../shared/products/schema";
import { FavoriteButton, useFavorites } from "../../favorites";
import { useCatalogScrollPosition } from "../hooks";
import { tileBadge, tileMeta } from "../utils";
import type { CatalogViewProps } from "./CatalogSlides";

const EAGER_COUNT = 4;

export default function CatalogGrid({ products, status, focus }: CatalogViewProps) {
  const { favoriteKodes, toggle } = useFavorites();
  const { setLastActiveKode } = useCatalogScrollPosition();

  useEffect(() => {
    if (!focus) return;
    document
      .getElementById(`model-${focus.kode}`)
      ?.scrollIntoView({ behavior: "auto", block: "start" });
  }, [focus]);

  function badgeOf({ kode }: Product) {
    return tileBadge({
      soldOut: status.soldOut.has(kode),
      terlaris: status.terlaris.has(kode),
      baru: status.baru.has(kode),
      limited: status.limited.has(kode),
    });
  }

  return (
    <PhotoGrid columns={2}>
      {products.map((p, i) => (
        <ProductTile
          key={p.kode}
          product={p}
          meta={tileMeta(p)}
          badge={badgeOf(p)}
          eager={i < EAGER_COUNT}
          onOpen={() => setLastActiveKode(p.kode)}
          corner={
            <FavoriteButton
              onPhoto
              active={favoriteKodes.has(p.kode)}
              kode={p.kode}
              onToggle={() => {
                setLastActiveKode(p.kode);
                toggle(p.kode);
              }}
            />
          }
        />
      ))}
    </PhotoGrid>
  );
}
