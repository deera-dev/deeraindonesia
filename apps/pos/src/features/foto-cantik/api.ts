import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type { ProductPhoto } from "./schema";

const FN = "pos-foto";

export async function fetchProductPhotos(kodes: string[]): Promise<ProductPhoto[]> {
  if (!kodes?.length) return [];
  return invokeEdgeFunction<ProductPhoto[]>(FN, "product-photos", { kodes });
}

export async function fetchKolasePilihanByKode(kodes: string[]): Promise<Record<string, string>> {
  if (!kodes?.length) return {};
  return invokeEdgeFunction<Record<string, string>>(FN, "kolase", { kodes });
}

export async function fetchImageBlob(url: string, ms = 8000): Promise<Blob | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.blob();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
