import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addSeriToSet,
  createCollage,
  fetchGenerationSets,
  finishLineup,
  publishGenerationSet,
  regenerateGeneration,
  searchTransferTargets,
  startLineup,
  transferGenerationSet,
} from "./api";

export const historyKeys = {
  all: ["generation-sets"] as const,
  list: (search: string, page: number) => ["generation-sets", "list", search, page] as const,
  transferTargets: (search: string, excludeKode: string | null) =>
    ["transfer-targets", search, excludeKode] as const,
};

export function useGenerationSetsQuery(search: string, page: number) {
  return useQuery({
    queryKey: historyKeys.list(search, page),
    queryFn: () => fetchGenerationSets({ search, page }),
    placeholderData: keepPreviousData,
  });
}

export function usePublishSetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: publishGenerationSet,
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
