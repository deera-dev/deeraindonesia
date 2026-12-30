import { useProducts } from "@deera/shared/features/products/hooks";
import type { Product } from "@deera/shared/features/products/schema";
import { useEffect, useRef, useState } from "react";

export function firstUkuranBerharga(product: Product): string | null {
  const variants = (product.variants ?? []).filter((v) => v.harga > 0);
  return variants[0]?.size ?? null;
}

function waitForCardImages(el: HTMLElement | null): Promise<void[]> {
  const imgs = el ? el.querySelectorAll("img") : [];
  return Promise.all(
    Array.from(imgs).map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
    }),
  );
}

export function useBlastFotoProduk(campaignId: string, productKodes: string[]) {
  const { products = [] } = useProducts();
  const blastProducts = productKodes
    .map((kode) => (products ?? []).find((p) => p.kode === kode))
    .filter((p): p is Product => !!p);

  const [prepared, setPrepared] = useState<{ campaignId: string; files: File[] } | null>(null);
  // The campaign can change while this stays mounted. Its photos must never go out with another one.
  const productFiles = prepared?.campaignId === campaignId ? prepared.files : null;
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    let cancelled = false;
    if (blastProducts.length === 0) {
      setPrepared({ campaignId, files: [] });
      return;
    }
    setPrepared(null);
    (async () => {
      const { toPng } = await import("html-to-image");
      await Promise.all(cardRefs.current.map((el) => (el ? waitForCardImages(el) : null)));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const files: File[] = [];
      for (let i = 0; i < blastProducts.length; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        try {
          const dataUrl = await toPng(el, { pixelRatio: 3 });
          const blob = await (await fetch(dataUrl)).blob();
          files.push(new File([blob], `${blastProducts[i]!.kode}.png`, { type: "image/png" }));
        } catch {}
      }
      if (!cancelled) setPrepared({ campaignId, files });
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId, blastProducts.length]);

  const preparingPhotos = blastProducts.length > 0 && productFiles === null;

  return { blastProducts, productFiles, preparingPhotos, cardRefs };
}
