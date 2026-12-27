import { useMemo } from "react";
import { useDashboardQuery, useFalAccountQuery } from "./queries";
import { computeStats } from "./utils";

export function useDashboard() {
  const { data, isLoading, error, dataUpdatedAt } = useDashboardQuery();
  const stats = useMemo(
    () => (data ? computeStats(data, new Date(dataUpdatedAt)) : null),
    [data, dataUpdatedAt],
  );
  return { stats, loading: isLoading, error };
}

export function useFalAccount() {
  const { data, isLoading, error } = useFalAccountQuery();
  return { account: data ?? null, loading: isLoading, error };
}

export type { ActivityItem, AttentionItem, DashboardStats, FalAccount } from "./schema";
export {
  formatRp,
  formatRpShort,
  formatUsd,
  greeting,
  timeAgo,
  ungeneratedItem,
  usdToRp,
} from "./utils";
