import { useQuery } from "@tanstack/react-query";
import { fetchDashboardData, fetchFalAccount } from "./api";

export const FAL_ACCOUNT_STALE_MS = 5 * 60 * 1000;

export const dashboardKeys = {
  all: ["studio-dashboard"] as const,
  falAccount: ["studio-dashboard", "fal-account"] as const,
};

export function useDashboardQuery() {
  return useQuery({ queryKey: dashboardKeys.all, queryFn: () => fetchDashboardData(new Date()) });
}

export function useFalAccountQuery() {
  return useQuery({
    queryKey: dashboardKeys.falAccount,
    queryFn: fetchFalAccount,
    staleTime: FAL_ACCOUNT_STALE_MS,
    retry: false,
  });
}
