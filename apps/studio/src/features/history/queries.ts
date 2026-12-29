import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addSeriToSet,
  createCollage,
  deleteGeneration,
  ensureProductSet,
  fetchGenerationSet,
  fetchGenerationSets,
  fetchProductColors,
  fetchProductPhotos,
  fetchUngeneratedProducts,
  finishLineup,
  publishGenerationSet,
  regenerateGeneration,
  searchTransferTargets,
  startLineup,
  transferGenerationSet,
} from "./api";
import { isRunning, SET_POLL_MS } from "./utils";

export const historyKeys = {
  all: ["generation-sets"] as const,
  list: (search: string, page: number) => ["generation-sets", "list", search, page] as const,
  detail: (id: string) => ["generation-sets", "detail", id] as const,
  transferTargets: (search: string, excludeKode: string | null) =>
    ["transfer-targets", search, excludeKode] as const,
  productPhotos: (kode: string | null) => ["product-photos", kode] as const,
  productColors: (kode: string | null) => ["product-colors", kode] as const,
  ungenerated: ["ungenerated-products"] as const,
};

export function useProductPhotosQuery(kode: string | null) {
  return useQuery({
    queryKey: historyKeys.productPhotos(kode),
    queryFn: () => fetchProductPhotos(kode as string),
    enabled: !!kode,
  });
}

export function useProductColorsQuery(kode: string | null) {
  return useQuery({
    queryKey: historyKeys.productColors(kode),
    queryFn: () => fetchProductColors(kode as string),
    enabled: !!kode,
  });
}

export function useUngeneratedProductsQuery() {
  return useQuery({ queryKey: historyKeys.ungenerated, queryFn: fetchUngeneratedProducts });
}

export function useEnsureProductSetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ensureProductSet,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: historyKeys.all }),
        queryClient.invalidateQueries({ queryKey: historyKeys.ungenerated }),
      ]),
  });
}

export function useGenerationSetsQuery(search: string, page: number) {
  return useQuery({
    queryKey: historyKeys.list(search, page),
    queryFn: () => fetchGenerationSets({ search, page }),
    placeholderData: keepPreviousData,
  });
}

export function useGenerationSetQuery(id: string) {
  return useQuery({
    queryKey: historyKeys.detail(id),
    queryFn: () => fetchGenerationSet(id),
    refetchInterval: (query) =>
      query.state.data && isRunning(query.state.data.status) ? SET_POLL_MS : false,
  });
}

export function usePublishSetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: publishGenerationSet,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: historyKeys.all }),
  });
}

export function useDeleteGenerationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteGeneration,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: historyKeys.all }),
  });
}

export function useTransferSetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: transferGenerationSet,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: historyKeys.all }),
  });
}

export function useTransferTargetsQuery(search: string, excludeKode: string | null) {
  return useQuery({
    queryKey: historyKeys.transferTargets(search, excludeKode),
    queryFn: () => searchTransferTargets(search, excludeKode),
    enabled: search.trim().length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useAddSeriMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addSeriToSet,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: historyKeys.all }),
  });
}

export function useRegenerateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: regenerateGeneration,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: historyKeys.all }),
  });
}

export function useCreateCollageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCollage,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: historyKeys.all }),
  });
}

export function useStartLineupMutation() {
  return useMutation({ mutationFn: startLineup });
}

export function useFinishLineupMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: finishLineup,
    onSuccess: (result) => {
      if (result.status === "completed") {
        return queryClient.invalidateQueries({ queryKey: historyKeys.all });
      }
    },
  });
}
