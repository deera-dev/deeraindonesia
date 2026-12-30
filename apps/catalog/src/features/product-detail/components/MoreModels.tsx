import { PhotoGrid } from "@deera/shared/components/aurum";
import { Link } from "@tanstack/react-router";
import ProductTile from "../../../shared/components/ProductTile";
import type { Product } from "../../../shared/products/schema";
import { getAdjacentKodes, getNearbyProducts } from "../utils";
import SectionLabel from "./SectionLabel";

const linkCls =
  "inline-flex items-center min-h-11 font-body text-sm font-bold text-aurum-text-muted hover:text-aurum-text transition";

interface MoreModelsProps {
  products: Product[] | null;
  kode: string;
}

export default function MoreModels({ products, kode }: MoreModelsProps) {
  const nearby = getNearbyProducts(products, kode);
  const { prevKode, nextKode } = getAdjacentKodes(products, kode);
  if (nearby.length === 0) return null;

  return (
    <section className="space-y-2">
      <SectionLabel>Model lain</SectionLabel>
      <PhotoGrid className="lg:!grid-cols-3">
        {nearby.map((p) => (
          <ProductTile key={p.kode} product={p} />
        ))}
      </PhotoGrid>
      {(prevKode || nextKode) && (
        <div className="flex justify-between gap-3">
          {prevKode && (
            <Link to="/code/$kode" params={{ kode: prevKode }} className={linkCls}>
              ← Sebelumnya
            </Link>
          )}
          {nextKode && (
            <Link to="/code/$kode" params={{ kode: nextKode }} className={`${linkCls} ml-auto`}>
              Selanjutnya →
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
