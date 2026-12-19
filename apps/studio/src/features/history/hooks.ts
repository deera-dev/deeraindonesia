import {
  useAddSeriMutation,
  useCreateCollageMutation,
  useGenerationSetsQuery,
  usePublishSetMutation,
  useRegenerateMutation,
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

export function useAddSeri() {
  const m = useAddSeriMutation();
  return { addSeri: m.mutateAsync, adding: m.isPending };
}

export function useRegenerate() {
  const m = useRegenerateMutation();
  return { regenerate: m.mutateAsync, regenerating: m.isPending };
}

export function useCreateCollage() {
  const m = useCreateCollageMutation();
  return { createCollage: m.mutateAsync, creating: m.isPending };
}

export function useTransferTargets(search: string, excludeKode: string | null) {
  const { data, isFetching, error } = useTransferTargetsQuery(search, excludeKode);
  return { targets: search.trim() ? (data ?? []) : [], searching: isFetching, error };
}

export type {
  Generation,
  GenerationSet,
  GenerationSetStatus,
  SeriDraft,
  TransferResult,
  TransferTarget,
} from "./schema";
export {
  COST_PER_PHOTO,
  canAddSeriDraft,
  canRegenerate,
  collagePhotos,
  coverImage,
  displayLabel,
  formatDate,
  formatRp,
  generationLabel,
  isRunning,
  MAX_ADD_SERI,
  MAX_CORRECTION_NOTE,
  MAX_CORRECTION_REFERENCES,
  pickCollagePhoto,
  publishPlan,
  readySeriEntries,
  regenerateConfirmText,
  STATUS_LABELS,
  STATUS_TONE,
  sortGenerations,
  totalPages,
  transferConfirmText,
} from "./utils";
