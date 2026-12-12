import { useFinanceConfigQuery, useSaveFinanceConfigMutation } from "./queries";
import { DEFAULT_FINANCE_CONFIG, type FinanceConfig, type FinanceConfigKey } from "./utils";

export function useFinanceConfig(): { config: FinanceConfig; loading: boolean } {
  const { data, isLoading } = useFinanceConfigQuery();
  return { config: data ?? DEFAULT_FINANCE_CONFIG, loading: isLoading };
}

export function useSaveFinanceConfig() {
  const { mutateAsync } = useSaveFinanceConfigMutation();
  return (key: FinanceConfigKey, nilai: number) => mutateAsync({ key, nilai });
}
