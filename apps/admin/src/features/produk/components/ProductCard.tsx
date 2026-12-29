import { PhotoTile } from "@deera/shared/components/aurum";
import type { Product } from "@deera/shared/features/products/schema";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { BADGE_META, totalStok } from "../utils";
import BadgeIcon from "./BadgeIcon";

const LOCS = [
  { key: "gudang", label: "GD" },
  { key: "cideng", label: "CD" },
  { key: "tegalgubug", label: "TG" },
] as const;

export interface StokCounts {
  gudang?: number;
  cideng?: number;
  tegalgubug?: number;
  ngorder?: number;
}

type CardProduct = Pick<Product, "kode" | "image" | "variants" | "discontinued"> & {
  seri_warna?: string | null;
};

export interface ProductCardProps {
  product: CardProduct;
  stok?: StokCounts;
  hasStok?: boolean;
  belumKePasar?: string[];
  badge?: string | null;
  keepQty?: number;
  /** Collage thumbnail, shown while ticking because that is the picture that gets sent. */
  kolase?: string | null;
  selecting?: boolean;
  selected?: boolean;
  onTap?: () => void;
}

function photoKind(p: CardProduct, kolase: string | null | undefined) {
  if (kolase) return "Kolase";
  if (p.seri_warna) return "Seri warna";
  return p.image ? "Foto utama" : "Tanpa foto";
}

export default function ProductCard({
  product: p,
  stok = {},
  hasStok = true,
  belumKePasar = [],
  badge = null,
  keepQty = 0,
  kolase,
  selecting = false,
  selected = false,
  onTap,
}: ProductCardProps) {
  const bm = badge ? BADGE_META[badge] : null;
  const total = totalStok(stok);
  // Without a stock row but with a photo, the stock was never counted, so it is not "Habis".
  const isHabis = total === 0 && (hasStok || !p.image);
  const sizes = [...new Set((p.variants ?? []).map((v) => v.size).filter(Boolean))].join(" · ");

  return (
    <article
      className={`${bm ? bm.frame : "bg-aurum-surface"} relative min-w-0 rounded-[22px] p-1`}
      data-badge={badge ?? undefined}
    >
      <PhotoTile
        photo={selecting && kolase ? kolase : p.image}
        title={p.kode}
        meta={
          <>
            {sizes}
            {keepQty > 0 && <span className="block text-aurum-lime">{keepQty} Keep</span>}
          </>
        }
        label={p.discontinued ? "Sold out" : undefined}
        count={selecting ? (selected ? "✓" : undefined) : isHabis ? "Habis" : total || "–"}
        dimmed={p.discontinued || (!selecting && isHabis)}
        selected={selected}
        pressed={selecting ? selected : undefined}
        onOpen={onTap}
        openLabel={selecting ? `Pilih ${p.kode}` : `Buka ${p.kode}`}
      />
      {bm && !p.discontinued && (
        <span
          role="img"
          aria-label={bm.label}
          title={`${bm.label}, ${bm.hint}`}
          className={`absolute left-2 top-2 w-6 h-6 rounded-full ${bm.bg} text-white flex items-center justify-center`}
        >
          <BadgeIcon name={badge!} className="w-3.5 h-3.5" />
        </span>
      )}
      {selecting ? (
        <p className="pt-1 pb-0.5 text-center font-body text-[13px] font-semibold leading-5 text-aurum-text-muted">
          {photoKind(p, kolase)}
        </p>
      ) : (
        <p className="pt-1 pb-0.5 flex flex-wrap justify-around gap-x-1 font-body text-[13px] leading-5 tabular-nums">
          {LOCS.map(({ key, label }) => {
            const val = stok[key] ?? 0;
            const neverHere = val === 0 && belumKePasar.includes(key);
            return (
              <span
                key={key}
                title={
                  neverHere ? `${p.kode} belum pernah dibawa ke ${getMarketLabel(key)}` : undefined
                }
                className={
                  neverHere || (val > 0 && val < 3)
                    ? "text-aurum-warning"
                    : val === 0
                      ? "text-aurum-text-muted"
                      : "text-aurum-text"
                }
              >
                <span className="text-[11px] font-semibold">{label}</span>{" "}
                <strong className="font-extrabold">{val}</strong>
              </span>
            );
          })}
        </p>
      )}
    </article>
  );
}
