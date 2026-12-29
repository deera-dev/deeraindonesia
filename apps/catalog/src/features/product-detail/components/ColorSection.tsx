import { cldUrl } from "@deera/shared/lib/cloudinary";
import { productColors } from "../../../shared/lib/seo";
import type { Product } from "../../../shared/products/schema";
import type { ProductMedia } from "../media";
import SectionLabel from "./SectionLabel";

interface ColorSectionProps {
  product: Product;
  colors: Pick<ProductMedia, "swatches" | "activeWarna" | "seriWarnaIndex">;
  onPick: (warna: string) => void;
  onOpenSeriWarna: () => void;
}

function ColorNames({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  return (
    <ul aria-label="Nama warna" className="flex flex-wrap content-start gap-1.5">
      {names.map((w) => (
        <li
          key={w}
          className="px-3 rounded-full bg-aurum-surface font-body text-sm font-semibold leading-8 capitalize"
        >
          {w.toLowerCase()}
        </li>
      ))}
    </ul>
  );
}

export default function ColorSection({
  product,
  colors,
  onPick,
  onOpenSeriWarna,
}: ColorSectionProps) {
  const { swatches, activeWarna, seriWarnaIndex } = colors;
  const names: string[] = productColors(product);
  const count = names.length > 1 ? `1 seri isi ${names.length} warna` : undefined;

  if (swatches.length > 1) {
    const withPhoto = new Set(swatches.map((s) => s.warna));
    return (
      <section className="space-y-2">
        <SectionLabel aside={count}>Warna</SectionLabel>
        <div className="flex flex-wrap gap-2">
          {swatches.map(({ warna, photo }) => {
            const active = warna === activeWarna;
            return (
              <button
                key={warna}
                type="button"
                onClick={() => onPick(warna)}
                aria-label={`Pilih warna ${warna}`}
                aria-current={active}
                className="w-14 text-center"
              >
                <span
                  className={`block h-[68px] overflow-hidden rounded-[15px] border-2 bg-aurum-surface-raised ${active ? "border-aurum-accent" : "border-transparent"}`}
                >
                  {photo && (
                    <img
                      src={cldUrl(photo, { width: 150 })}
                      alt=""
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  )}
                </span>
                <span
                  className={`block mt-1 font-body text-[13px] font-semibold leading-tight capitalize break-words ${active ? "text-aurum-text" : "text-aurum-text-muted"}`}
                >
                  {warna.toLowerCase()}
                </span>
              </button>
            );
          })}
        </div>
        <ColorNames names={names.filter((w) => !withPhoto.has(w))} />
      </section>
    );
  }

  const seriPhoto = seriWarnaIndex >= 0 ? product.seri_warna : null;
  if (!seriPhoto && names.length === 0) return null;
  return (
    <section className="space-y-2">
      <SectionLabel aside={count}>{seriPhoto ? "Seri Warna" : "Warna"}</SectionLabel>
      <div className="flex gap-3">
        {seriPhoto && (
          <button
            type="button"
            onClick={onOpenSeriWarna}
            aria-label={`Lihat seri warna ${product.kode}`}
            className="block shrink-0 w-28 aspect-[3/2] overflow-hidden rounded-[15px] bg-aurum-surface-raised"
          >
            <img
              src={cldUrl(seriPhoto, { width: 400 })}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </button>
        )}
        <ColorNames names={names} />
      </div>
    </section>
  );
}
