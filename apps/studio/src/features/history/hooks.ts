import {
  useGenerationSetsQuery,
  usePublishSetMutation,
  useTransferSetMutation,
  useTransferTargetsQuery,
} from "./queries";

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

export function usePublishSet() {
  const m = usePublishSetMutation();
  return { publish: m.mutateAsync, publishing: m.isPending };
}

export function useTransferSet() {
  const m = useTransferSetMutation();
  return { transfer: m.mutateAsync, transferring: m.isPending };
}

export function useTransferTargets(search: string, excludeKode: string | null) {
  const { data, isFetching, error } = useTransferTargetsQuery(search, excludeKode);
  return { targets: search.trim() ? (data ?? []) : [], searching: isFetching, error };
}

export type {
  Generation,
  GenerationSet,
  GenerationSetStatus,
  TransferResult,
  TransferTarget,
} from "./schema";
export {
  coverImage,
  displayLabel,
  formatDate,
  formatRp,
  generationLabel,
  publishPlan,
  STATUS_LABELS,
  STATUS_TONE,
  sortGenerations,
  totalPages,
  transferConfirmText,
} from "./utils";
