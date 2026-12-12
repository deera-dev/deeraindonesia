import { useQuery } from "@tanstack/react-query";
import { fetchDashboardData } from "./api";

export const dashboardKeys = {
  all: ["studio-dashboard"] as const,
};

export function useDashboardQuery() {
  return useQuery({ queryKey: dashboardKeys.all, queryFn: fetchDashboardData });
}
