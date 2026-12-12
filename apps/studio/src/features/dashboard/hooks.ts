import { useMemo } from "react";
import { useDashboardQuery } from "./queries";
import { computeStats } from "./utils";

export function useDashboard() {
  const { data, isLoading, error, dataUpdatedAt } = useDashboardQuery();
  const stats = useMemo(
    () => (data ? computeStats(data, new Date(dataUpdatedAt)) : null),
    [data, dataUpdatedAt],
  );
  return { stats, loading: isLoading, error };
}

export type { ActivityItem, DashboardStats } from "./schema";
export { formatRp, greeting, timeAgo } from "./utils";
