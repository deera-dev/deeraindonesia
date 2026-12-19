import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchFreeformHistory,
  pollFreeform,
  startComboPhoto,
  startFreeform,
  startMarketingPhoto,
} from "./api";
import { isFinished, POLL_INTERVAL_MS } from "./utils";

export const freeformKeys = {
  history: ["freeform-history"] as const,
  poll: (id: string) => ["freeform-poll", id] as const,
};

export function useFreeformHistoryQuery() {
  return useQuery({ queryKey: freeformKeys.history, queryFn: fetchFreeformHistory });
}

export function useStartFreeformMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startFreeform,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: freeformKeys.history }),
  });
}

export function useStartMarketingPhotoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startMarketingPhoto,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: freeformKeys.history }),
  });
}

export function useStartComboPhotoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startComboPhoto,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: freeformKeys.history }),
  });
}

export function useFreeformPollQuery(id: string | null) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: freeformKeys.poll(id ?? ""),
    queryFn: async () => {
      const result = await pollFreeform(id as string);
      if (isFinished(result.status)) {
        await queryClient.invalidateQueries({ queryKey: freeformKeys.history });
      }
      return result;
    },
    enabled: !!id,
    refetchInterval: (query) => (isFinished(query.state.data?.status) ? false : POLL_INTERVAL_MS),
    refetchIntervalInBackground: true,
    retry: 3,
  });
}
