import { useQuery } from "@tanstack/react-query";
import { fetchPackSources } from "./api";

export const packKeys = { sources: ["ngorder-pack", "sources"] };

export function usePackSourcesQuery() {
  return useQuery({
    queryKey: packKeys.sources,
    queryFn: fetchPackSources,
    refetchOnMount: "always",
  });
}
