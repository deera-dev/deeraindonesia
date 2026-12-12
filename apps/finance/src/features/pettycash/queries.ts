import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deletePettycash, fetchPettycashAll, savePettycash } from "./api";
import type { Pettycash, PettycashPayload } from "./schema";

export const pettycashKeys = {
  all: ["pettycash", "all"],
};

export function usePettycashAllQuery() {
  return useQuery({
    queryKey: pettycashKeys.all,
    queryFn: fetchPettycashAll,
  });
}

function invalidatePettycash(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: pettycashKeys.all });
}

export function useSavePettycashMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      payload,
      editing,
    }: {
      payload: PettycashPayload;
      editing: Pick<Pettycash, "id"> | null | undefined;
    }) => savePettycash({ payload, editing }),
    onSuccess: () => invalidatePettycash(queryClient),
  });
}

export function useDeletePettycashMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePettycash(id),
    onSuccess: () => invalidatePettycash(queryClient),
  });
}
