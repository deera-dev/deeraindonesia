import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { pollGenerateSet, searchProducts, startGenerateSet } from "./api";
import { isFinished, POLL_INTERVAL_MS } from "./utils";

export const generateKeys = {
  poll: (setId: string) => ["generate-set", setId] as const,
  products: (search: string) => ["generate-products", search] as const,
  history: ["generation-sets"] as const,
};

export function useStartGenerateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startGenerateSet,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: generateKeys.history }),
  });
}

export function useGeneratePollQuery(setId: string | null) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: generateKeys.poll(setId ?? ""),
    queryFn: async () => {
      const result = await pollGenerateSet(setId as string);
      if (isFinished(result.status)) {
        await queryClient.invalidateQueries({ queryKey: generateKeys.history });
      }
      return result;
    },
    enabled: !!setId,
    // A finished answer from before says nothing about a set that was started again.
    staleTime: 0,
    refetchInterval: (query) => (isFinished(query.state.data?.status) ? false : POLL_INTERVAL_MS),
    refetchIntervalInBackground: true,
    retry: 3,
  });
}

export function useProductSearchQuery(search: string, enabled: boolean) {
  return useQuery({
    queryKey: generateKeys.products(search),
    queryFn: () => searchProducts(search),
    enabled,
    placeholderData: keepPreviousData,
  });
}
