import type { Product } from "@deera/shared/features/products/schema";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { formatHarga } from "@deera/shared/lib/constants";
import { useState } from "react";
import PhotoLightbox from "../../../../shared/components/PhotoLightbox";
import { BADGE_META } from "../../utils";
import BadgeIcon from "../BadgeIcon";

const link =
  "min-h-11 font-body text-sm font-bold text-aurum-text underline underline-offset-4 text-left";

export default function DetailTop({
  product: p,
  badge,
  keepQty,
  onBadge,
  onSaveImage,
}: {
  product: Pick<Product, "kode" | "bahan" | "hpp" | "image" | "detail" | "variants">;
  badge: string | null;
  keepQty: number;
  onBadge: () => void;
  onSaveImage: () => void;
}) {
  const [photo, setPhoto] = useState<number | null>(null);
  const photos = [p.image, ...(Array.isArray(p.detail) ? p.detail : [])].filter(
    (u): u is string => !!u,
  );
  const variants = (p.variants ?? []).filter((v) => v.harga > 0);
  const bm = badge ? BADGE_META[badge] : null;

  return (
    <div className="flex gap-4">
      {photos.length > 0 && (
        <div className="shrink-0 w-28">
          <button
            type="button"
            onClick={() => setPhoto(0)}
            aria-label={photos.length > 1 ? `Lihat ${photos.length} foto` : "Lihat foto"}
            data-badge={badge ?? undefined}
            className={`relative block w-full h-[150px] overflow-hidden rounded-[18px] ${bm?.frame ?? ""}`}
          >
            <img
              src={cldUrl(photos[0]!, { width: 336, height: 450, crop: "fill" })}
              alt={p.kode}
              className="w-full h-full object-cover rounded-[15px]"
            />
            {photos.length > 1 && (
              <span className="absolute right-1.5 bottom-1.5 px-2 rounded-full bg-black/60 text-white font-body text-[13px] font-bold leading-6">
                {photos.length} foto
              </span>
            )}
          </button>
        </div>
      )}
      <div className="flex-1 min-w-0 space-y-1 font-body text-[15px] text-aurum-text">
        {variants.length > 0 && (
          <div data-testid="variant-chips">
            {variants.map((v) => (
              <p key={v.size} className="tabular-nums">
                <strong className="text-lg font-extrabold">Rp {formatHarga(v.harga)}</strong>{" "}
                <span className="text-sm font-semibold text-aurum-text-muted">{v.size}</span>
              </p>
            ))}
          </div>
        )}
        {p.bahan && <p>{p.bahan}</p>}
        {!!p.hpp && p.hpp > 0 && (
          <p className="text-sm text-aurum-text-muted tabular-nums">HPP Rp {formatHarga(p.hpp)}</p>
        )}
        {keepQty > 0 && <p className="text-sm font-bold text-aurum-accent">{keepQty} di-Keep</p>}
        {bm && (
          <button
            type="button"
            data-testid="rarity-banner"
            onClick={onBadge}
            className={`rar-fill ${bm.frame.split(" ")[1]} inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-full text-sm font-bold text-white [text-shadow:0_1px_3px_rgba(0,0,0,.55)]`}
          >
            <BadgeIcon name={badge!} />
            {bm.tier}, {bm.label}
          </button>
        )}
        {p.image && (
          <button type="button" onClick={onSaveImage} className={`block ${link}`}>
            Unduh gambar
          </button>
        )}
      </div>
      <PhotoLightbox
        images={photos.map((u) => cldUrl(u, { width: 1080 }))}
        index={photo}
        onClose={() => setPhoto(null)}
        onNavigate={(d) => setPhoto((i) => (i === null ? null : i + d))}
      />
    </div>
  );
}
