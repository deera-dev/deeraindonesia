import { useQuery } from "@tanstack/react-query";
import { fetchImageBlob, fetchKolasePilihanByKode, fetchProductPhotos } from "./api";
import type { FotoCantikPhoto, ProductPhoto, SizesByKode } from "./schema";

export const fotoCantikKeys = {
  photos: (kodes: string[], sizes: SizesByKode) => ["foto-cantik", kodes, sizes] as const,
};

export function useFotoCantikQuery(
  kodes: string[],
  toUrl: (product: Partial<ProductPhoto>) => string | null,
  sizes: SizesByKode = {},
) {
  return useQuery({
    queryKey: fotoCantikKeys.photos(kodes, sizes),
    enabled: kodes.length > 0,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<FotoCantikPhoto[]> => {
      const [products, kolaseByKode] = await Promise.all([
        fetchProductPhotos(kodes),
        fetchKolasePilihanByKode(kodes),
      ]);
      const byKode = new Map(products.map((p) => [p.kode, p]));
      return Promise.all(
        kodes.map(async (kode) => {
          const p: Partial<ProductPhoto> = byKode.get(kode) ?? { kode };
          // Kolase deerastudio (kalau sudah pernah dibuat utk produk ini)
          // diutamakan drpd foto utama/seri warna — lihat fetchKolasePilihanByKode.
          const url = kolaseByKode[kode] || toUrl(p);
          const blob = url ? await fetchImageBlob(url) : null;
          return { kode, size: sizes[kode] ?? "", url, blob };
        }),
      );
    },
  });
}
