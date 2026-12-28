import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { type SearchScope, searchRecords } from "./api";

export const searchKeys = {
  records: (scope: SearchScope, query: string, kodes: string[]) =>
    ["search", scope, query, kodes] as const,
};

export function useSearchRecordsQuery(scope: SearchScope, query: string, kodes: string[]) {
  return useQuery({
    queryKey: searchKeys.records(scope, query, kodes),
    queryFn: () => searchRecords(scope, query, kodes),
    enabled: query.length >= 2,
    placeholderData: keepPreviousData,
    retry: false,
  });
}
