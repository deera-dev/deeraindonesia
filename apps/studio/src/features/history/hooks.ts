import { useEffect, useRef, useState } from "react";
import {
  useAddSeriMutation,
  useCreateCollageMutation,
  useFinishLineupMutation,
  useGenerationSetsQuery,
  usePublishSetMutation,
  useRegenerateMutation,
  useStartLineupMutation,
  useTransferSetMutation,
  useTransferTargetsQuery,
} from "./queries";
import type { LineupStartInput } from "./schema";
import { LINEUP_POLL_MS } from "./utils";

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

export type LineupState =
  | { status: "idle" }
  | { status: "processing"; requestId: string; style: string }
  | { status: "completed"; imageUrl: string }
  | { status: "failed"; error: string };

export function useLineupGeneration(setId: string, pollMs: number = LINEUP_POLL_MS) {
  const startMutation = useStartLineupMutation();
  const finishMutation = useFinishLineupMutation();
  const [state, setState] = useState<LineupState>({ status: "idle" });
  const finish = useRef(finishMutation.mutateAsync);
  finish.current = finishMutation.mutateAsync;

  useEffect(() => {
    if (state.status !== "processing") return;
    const timer = setTimeout(async () => {
      try {
        const res = await finish.current({
          setId,
          requestId: state.requestId,
          style: state.style,
        });
        if (res.status === "completed" && res.imageUrl) {
          setState({ status: "completed", imageUrl: res.imageUrl });
        } else if (res.status === "failed") {
          setState({ status: "failed", error: res.error ?? "Lineup warna gagal dibuat." });
        } else {
          setState((prev) => (prev.status === "processing" ? { ...prev } : prev));
        }
      } catch (err) {
        setState({
          status: "failed",
          error: err instanceof Error ? err.message : "Lineup warna gagal dibuat.",
        });
      }
    }, pollMs);
    return () => clearTimeout(timer);
  }, [state, setId, pollMs]);

  async function start(input: Omit<LineupStartInput, "setId">) {
    const requestId = await startMutation.mutateAsync({ ...input, setId });
    setState({ status: "processing", requestId, style: input.style });
  }

  return { state, start, starting: startMutation.isPending };
}

export function useTransferTargets(search: string, excludeKode: string | null) {
  const { data, isFetching, error } = useTransferTargetsQuery(search, excludeKode);
  return { targets: search.trim() ? (data ?? []) : [], searching: isFetching, error };
}

export type {
  Generation,
  GenerationSet,
  GenerationSetStatus,
  LineupColorDraft,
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
  LINEUP_MAX_COLORS,
  LINEUP_STYLE_OPTIONS,
  lineupDraftFromSet,
  lineupProblem,
  MAX_ADD_SERI,
  MAX_CORRECTION_NOTE,
  MAX_CORRECTION_REFERENCES,
  moveItem,
  pickCollagePhoto,
  publishPlan,
  readyLineupColors,
  readySeriEntries,
  regenerateConfirmText,
  STATUS_LABELS,
  STATUS_TONE,
  sortGenerations,
  totalPages,
  transferConfirmText,
} from "./utils";
