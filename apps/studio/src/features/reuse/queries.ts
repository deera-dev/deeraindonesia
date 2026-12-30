import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchSources, fetchTargets, reusePhotos } from "./api";
import type { ReuseInput } from "./schema";

export const reuseKeys = {
  all: ["reuse-photos"] as const,
  sources: (kode: string, search: string) => ["reuse-photos", "sources", kode, search] as const,
  targets: (setId: string, search: string) => ["reuse-photos", "targets", setId, search] as const,
};

export function useSourcesQuery(kode: string | null, search: string) {
  return useQuery({
    queryKey: reuseKeys.sources(kode ?? "", search),
    queryFn: () => fetchSources(kode as string, search),
    enabled: !!kode,
    placeholderData: (previous) => (previous?.target.kode === kode ? previous : undefined),
    retry: 1,
  });
}

export function useTargetsQuery(setId: string | null, search: string) {
  return useQuery({
    queryKey: reuseKeys.targets(setId ?? "", search),
    queryFn: () => fetchTargets(setId as string, search),
    enabled: !!setId,
    placeholderData: keepPreviousData,
    retry: 1,
  });
}

export function useReusePhotosMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { input: ReuseInput; onPrint: (done: number) => void }) =>
      reusePhotos(v.input, v.onPrint),
    onSuccess: () =>
      Promise.all(
        [reuseKeys.all, ["generation-sets"], ["ungenerated-products"]].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
