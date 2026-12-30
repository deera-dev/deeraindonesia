import { cldUrl, cldVideoPoster, cldVideoUrl } from "@deera/shared/lib/cloudinary";
import type { Product } from "../../shared/products/schema";
import type { Media } from "./utils";

export interface Swatch {
  warna: string;
  photo: string | null | undefined;
}

export interface ProductMedia {
  media: Media[];
  photoCount: number;
  /** Position of the photo that shows every color, or -1. */
  seriWarnaIndex: number;
  swatches: Swatch[];
  activeWarna: string | null;
}

export function buildProductMedia(product: Product, selectedWarna: string | null): ProductMedia {
  const warnaImages = product.warna_images ?? {};
  const isMainPhoto = (image: string | null | undefined) => !!image && image === product.image;
  // The main photo's own entry alone doesn't count: there is no other colour to switch to.
  const hasWarnaImages = Object.values(warnaImages).some((entry) => !isMainPhoto(entry?.image));
  // Studio marks the main photo's colour by giving that colour the same photo.
  const defaultWarna =
    product.warna?.find((w) => isMainPhoto(warnaImages[w]?.image)) ?? product.warna?.[0] ?? null;
  const activeWarna = selectedWarna ?? defaultWarna;
  const isDefaultWarna = !hasWarnaImages || activeWarna === defaultWarna;
  const colorImage = isDefaultWarna ? product.image : warnaImages[activeWarna!]?.image;
  const colorDetail = isDefaultWarna
    ? (product.detail ?? [])
    : (warnaImages[activeWarna!]?.detail ?? []);

  const sources = (
    hasWarnaImages
      ? [colorImage, ...colorDetail]
      : [product.image, product.seri_warna, ...(product.detail ?? [])]
  ).filter((v): v is string => !!v);

  const media: Media[] = sources.map((raw, i) => ({
    type: "image",
    src: cldUrl(raw, { width: 1400 }),
    blurSrc: cldUrl(raw, { width: 48 }),
    alt: i === 0 ? product.kode : `${product.kode} ${i + 1}`,
  }));
  if (product.video) {
    media.push({
      type: "video",
      src: cldVideoUrl(product.video),
      poster: cldVideoPoster(product.video, { width: 900 }),
    });
  }

  return {
    media,
    photoCount: sources.length,
    seriWarnaIndex:
      !hasWarnaImages && product.seri_warna ? sources.indexOf(product.seri_warna) : -1,
    swatches: hasWarnaImages
      ? (product.warna ?? [])
          .filter((w) => w === defaultWarna || warnaImages[w]?.image)
          .map((w) => ({
            warna: w,
            photo: w === defaultWarna ? product.image : warnaImages[w]?.image,
          }))
      : [],
    activeWarna,
  };
}
