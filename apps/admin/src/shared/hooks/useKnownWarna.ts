import { useProducts } from "@deera/shared/features/products/hooks";
import { byUse } from "@deera/shared/lib/suggest";
import { useMemo } from "react";

/** Color names used on products so far, the most used first. */
export function useKnownWarna(): string[] {
  const { products } = useProducts();
  return useMemo(
    () =>
      byUse((products ?? []).flatMap((p) => p.warna ?? []).map((w) => w.toUpperCase())).filter(
        (w) => w !== "_",
      ),
    [products],
  );
}
