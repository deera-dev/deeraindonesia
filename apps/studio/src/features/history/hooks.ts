import { useGenerationSetsQuery } from "./queries";

export function useGenerationSets(search: string, page: number) {
  const { data, isLoading, isFetching, error } = useGenerationSetsQuery(search, page);
  return {
    sets: data?.sets ?? [],
    total: data?.total ?? 0,
    loading: isLoading,
    fetching: isFetching,
    error,
  };
}

export type { Generation, GenerationSet, GenerationSetStatus } from "./schema";
export {
  coverImage,
  displayLabel,
  formatDate,
  formatRp,
  generationLabel,
  STATUS_LABELS,
  STATUS_TONE,
  sortGenerations,
  totalPages,
} from "./utils";
