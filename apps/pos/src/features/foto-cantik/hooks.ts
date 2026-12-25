import { useMemo } from "react";
import type { SaleLike } from "../../shared/types";
import { useFotoCantikQuery } from "./queries";
import type { FotoCantikPhoto, ShareMethod } from "./schema";
import { buildShareText, photoFileName, pickPhotoUrl, sizesByKode, uniqueKodes } from "./utils";

export function useFotoCantik(sale: SaleLike | null | undefined) {
  const kodes = useMemo(() => uniqueKodes(sale), [sale]);
  const sizes = useMemo(() => sizesByKode(sale), [sale]);
  const q = useFotoCantikQuery(kodes, pickPhotoUrl, sizes);
  return { photos: q.data ?? [], loading: q.isLoading, error: q.error };
}

export async function sharePhotos(
  sale: SaleLike | null | undefined,
  selected: FotoCantikPhoto[],
): Promise<{ method: ShareMethod }> {
  const text = buildShareText(sale, selected);
  const files = selected
    .filter((p): p is FotoCantikPhoto & { blob: Blob } => Boolean(p.blob))
    .map(
      (p) =>
        new File([p.blob], photoFileName(p.kode, p.blob), { type: p.blob.type || "image/jpeg" }),
    );
  if (navigator.share) {
    try {
      if (files.length > 0 && navigator.canShare?.({ files })) {
        await navigator.share({ files, text });
        return { method: "share-file" };
      }
      await navigator.share({ text });
      return { method: "share-text" };
    } catch (err) {
      const name = (err as { name?: string } | null)?.name;
      if (name === "AbortError" || name === "InvalidStateError") return { method: "aborted" };
    }
  }
  return { method: "unsupported" };
}
