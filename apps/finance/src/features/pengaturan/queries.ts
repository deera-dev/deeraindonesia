import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchFinanceConfig, saveFinanceConfigValue } from "./api";
import type { FinanceConfigKey } from "./utils";

export const pengaturanKeys = {
  config: ["finance-config"],
};

export function useFinanceConfigQuery() {
  return useQuery({ queryKey: pengaturanKeys.config, queryFn: fetchFinanceConfig });
}

export function useSaveFinanceConfigMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, nilai }: { key: FinanceConfigKey; nilai: number }) =>
      saveFinanceConfigValue(key, nilai),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pengaturanKeys.config });
    },
  });
}
