import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchBepSources, saveBiayaPasar } from "./api";

export const bepKeys = { sources: ["laporan-bep", "sources"] as const };

export function useBepSourcesQuery() {
  return useQuery({ queryKey: bepKeys.sources, queryFn: fetchBepSources });
}

export function useSaveBiayaPasarMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: saveBiayaPasar,
    onSuccess: () => qc.invalidateQueries({ queryKey: bepKeys.sources }),
  });
}
