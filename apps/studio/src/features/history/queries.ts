import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchGenerationSets } from "./api";

export const historyKeys = {
  all: ["generation-sets"] as const,
  list: (search: string, page: number) => ["generation-sets", "list", search, page] as const,
};

export function useGenerationSetsQuery(search: string, page: number) {
  return useQuery({
    queryKey: historyKeys.list(search, page),
    queryFn: () => fetchGenerationSets({ search, page }),
    placeholderData: keepPreviousData,
  });
}
