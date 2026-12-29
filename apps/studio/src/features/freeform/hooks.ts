import {
  useFreeformHistoryQuery,
  useFreeformPollQuery,
  useStartComboPhotoMutation,
  useStartFreeformMutation,
  useStartMarketingPhotoMutation,
} from "./queries";

export function useFreeformHistory() {
  const { data, isLoading, error } = useFreeformHistoryQuery();
  return { items: data ?? [], loading: isLoading, error };
}

export function useStartFreeform() {
  const m = useStartFreeformMutation();
  return { start: m.mutateAsync, starting: m.isPending };
}

export function useStartMarketingPhoto() {
  const m = useStartMarketingPhotoMutation();
  return { startMarketing: m.mutateAsync, startingMarketing: m.isPending };
}

export function useStartComboPhoto() {
  const m = useStartComboPhotoMutation();
  return { startCombo: m.mutateAsync, startingCombo: m.isPending };
}

export function useFreeformResult(id: string | null) {
  const { data, error } = useFreeformPollQuery(id);
  return { result: data ?? null, error };
}

export type { FreeformItem, FreeformPoll } from "./schema";
export {
  ASPECT_OPTIONS,
  COST_PER_IMAGE,
  downloadName,
  formatRp,
  isFinished,
  MAX_PROMPT_LENGTH,
  REFERENCE_SLOTS,
  readyReferences,
} from "./utils";
