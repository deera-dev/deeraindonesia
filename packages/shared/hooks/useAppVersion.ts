import { QueryClient, useQuery } from "@tanstack/react-query";
import {
  currentBuild,
  fetchProductionVersion,
  isUpdateAvailable,
  type VersionApp,
} from "../lib/appVersion";

const CHECK_EVERY_MS = 5 * 60_000;

let versionClient: QueryClient | null = null;

function getVersionClient(): QueryClient {
  if (!versionClient) {
    versionClient = new QueryClient();
    versionClient.mount();
  }
  return versionClient;
}

export function useAppVersion(app: VersionApp) {
  const query = useQuery(
    {
      queryKey: ["app-version", app],
      queryFn: () => fetchProductionVersion(app),
      staleTime: 60_000,
      refetchInterval: CHECK_EVERY_MS,
      refetchIntervalInBackground: false,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      retry: 0,
      enabled: currentBuild.env !== "unknown",
    },
    getVersionClient(),
  );
  return {
    current: currentBuild,
    production: query.data ?? null,
    isChecking: query.isPending,
    isError: query.isError,
    updateAvailable: isUpdateAvailable(currentBuild, query.data),
  };
}
