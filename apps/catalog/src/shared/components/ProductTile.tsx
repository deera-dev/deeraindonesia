import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { productLabel } from "../lib/seo";
import type { Product } from "../products/schema";

export interface TileBadge {
  text: string;
  tone: "lime" | "danger";
}

const BADGE_TONE = {
  lime: "bg-aurum-lime text-aurum-on-tile",
  danger: "bg-aurum-danger text-aurum-on-tile",
};

interface ProductTileProps {
  product: Product;
  meta?: ReactNode;
  badge?: TileBadge | null;
  /** Control on the photo corner, outside the link. */
  corner?: ReactNode;
  /** Set for the photos on the first screen, so they don't wait for lazy loading. */
  eager?: boolean;
  onOpen?: () => void;
}

export default function ProductTile({
  product,
  meta,
  badge,
  corner,
  eager = false,
  onOpen,
}: ProductTileProps) {
  return (
    <div id={`model-${product.kode}`} className="relative min-w-0 scroll-mt-32">
      <Link
        to="/code/$kode"
        params={{ kode: product.kode }}
        onClick={onOpen}
        className="relative block w-full aspect-[3/4] overflow-hidden rounded-[18px] bg-aurum-surface-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aurum-accent"
      >
        <img
          src={cldUrl(product.image, { width: 400 }) ?? undefined}
          alt={`${productLabel(product)} ${product.kode}`}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
        {badge && (
          <span
            className={`absolute left-2 top-2 px-2 rounded-full font-body text-[13px] font-extrabold leading-6 ${BADGE_TONE[badge.tone]}`}
          >
            {badge.text}
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 px-2.5 pt-8 pb-2 bg-gradient-to-t from-black/80 to-transparent text-white">
          <span className="block font-body text-[15px] font-extrabold leading-tight tabular-nums break-words">
            {product.kode}
          </span>
          {meta && (
            <span className="block font-body text-[13px] font-semibold leading-tight">{meta}</span>
          )}
        </span>
      </Link>
      {corner && <div className="absolute right-0.5 top-0.5">{corner}</div>}
    </div>
  );
}
