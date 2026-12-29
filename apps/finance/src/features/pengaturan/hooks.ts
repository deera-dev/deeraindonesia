import { useFinanceConfigQuery, useSaveFinanceConfigMutation } from "./queries";
import { DEFAULT_FINANCE_CONFIG, type FinanceConfig, type FinanceConfigKey } from "./utils";

export function useFinanceConfig(): {
  config: FinanceConfig;
  loading: boolean;
  failed: boolean;
  retrying: boolean;
  retry: () => void;
} {
  const { data, isLoading, isError, isFetching, refetch } = useFinanceConfigQuery();
  return {
    config: data ?? DEFAULT_FINANCE_CONFIG,
    loading: isLoading,
    failed: isError,
    retrying: isFetching,
    retry: () => {
      refetch();
    },
  };
}

export function useSaveFinanceConfig() {
  const { mutateAsync } = useSaveFinanceConfigMutation();
  return (key: FinanceConfigKey, nilai: number) => mutateAsync({ key, nilai });
}
