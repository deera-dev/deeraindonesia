import { useEffect, useRef, useState } from "react";
import {
  useCheckVideoMutation,
  useContentPostsQuery,
  useCreateContentPostMutation,
  useCreatePosterMutation,
  useDeleteContentPostMutation,
  useGenerateCalendarMutation,
  useGenerateCaptionMutation,
  useProductSearchQuery,
  useScheduleContentPostMutation,
  useStartVideoMutation,
  useSuggestBottomCaptionMutation,
  useSuggestGroupStoryboardMutation,
  useSuggestHeadlineMutation,
  useSuggestStoryboardMutation,
  useUpdateContentPostMutation,
} from "./queries";
import type { CalendarProgress, CalendarResult, ClipJob, VideoStartRequest } from "./schema";
import { VIDEO_POLL_MS } from "./utils";

export function useContentPosts(search: string, page: number) {
  const { data, isLoading, error } = useContentPostsQuery(search, page);
  return { posts: data?.posts ?? [], total: data?.total ?? 0, loading: isLoading, error };
}

export function useUpdateContentPost() {
  const m = useUpdateContentPostMutation();
  return { save: m.mutateAsync, saving: m.isPending };
}

export function useScheduleContentPost() {
  return useScheduleContentPostMutation().mutateAsync;
}

export function useDeleteContentPost() {
  return useDeleteContentPostMutation().mutateAsync;
}

export function useGenerateCaption() {
  const m = useGenerateCaptionMutation();
  return { generate: m.mutateAsync, generating: m.isPending };
}

export function useCreateContentPost() {
  const m = useCreateContentPostMutation();
  return { create: m.mutateAsync, creating: m.isPending };
}

export function useProductSearch(search: string) {
  const { data, isLoading, error } = useProductSearchQuery(search);
  return { products: data ?? [], loading: isLoading, error };
}

export function useContentCalendar() {
  const m = useGenerateCalendarMutation();
  const [progress, setProgress] = useState<CalendarProgress | null>(null);
  async function run(month: string, postsPerWeek: number): Promise<CalendarResult> {
    setProgress(null);
    return m.mutateAsync({ month, postsPerWeek, onProgress: setProgress });
  }
  return { run, running: m.isPending, progress };
}

export type VideoState =
  | { status: "idle" }
  | { status: "processing"; clipJobs: ClipJob[]; mergeRequestId: string | null }
  | { status: "completed"; videoUrl: string; clipJobs: ClipJob[] }
  | { status: "failed"; error: string };

export function useVideoGeneration(pollMs: number = VIDEO_POLL_MS) {
  const startMutation = useStartVideoMutation();
  const checkMutation = useCheckVideoMutation();
  const [state, setState] = useState<VideoState>({ status: "idle" });
  const check = useRef(checkMutation.mutateAsync);
  check.current = checkMutation.mutateAsync;

  useEffect(() => {
    if (state.status !== "processing") return;
    const timer = setTimeout(async () => {
      try {
        const res = await check.current({
          clipJobs: state.clipJobs,
          mergeRequestId: state.mergeRequestId,
        });
        if (res.videoStatus === "completed" && res.videoUrl) {
          setState({ status: "completed", videoUrl: res.videoUrl, clipJobs: res.clipJobs });
        } else if (res.videoStatus === "failed") {
          setState({ status: "failed", error: res.errorMessage ?? "Video gagal dibuat." });
        } else {
          setState({
            status: "processing",
            clipJobs: res.clipJobs,
            mergeRequestId: res.mergeRequestId,
          });
        }
      } catch {
        setState((prev) => (prev.status === "processing" ? { ...prev } : prev));
      }
    }, pollMs);
    return () => clearTimeout(timer);
  }, [state, pollMs]);

  async function start(req: VideoStartRequest) {
    const clipJobs = await startMutation.mutateAsync(req);
    setState({ status: "processing", clipJobs, mergeRequestId: null });
  }

  return {
    state,
    start,
    starting: startMutation.isPending,
    reset: () => setState({ status: "idle" }),
  };
}

export function useSuggestHeadline() {
  const m = useSuggestHeadlineMutation();
  return { suggest: m.mutateAsync, suggesting: m.isPending };
}

export function useSuggestBottomCaption() {
  const m = useSuggestBottomCaptionMutation();
  return { suggestBottom: m.mutateAsync, suggestingBottom: m.isPending };
}

export function useSuggestStoryboard() {
  const m = useSuggestStoryboardMutation();
  return { suggestStoryboard: m.mutateAsync, suggestingStoryboard: m.isPending };
}

export function useSuggestGroupStoryboard() {
  const m = useSuggestGroupStoryboardMutation();
  return { suggestGroup: m.mutateAsync, suggestingGroup: m.isPending };
}

export function useCreatePoster() {
  const m = useCreatePosterMutation();
  return { createPoster: m.mutateAsync, creating: m.isPending };
}

export type {
  CalendarResult,
  ContentPost,
  ContentType,
  PhotoOption,
  PosterLineDraft,
  ProductOption,
} from "./schema";
export {
  allowsManyPhotos,
  buildPosterRequest,
  CONTENT_TYPE_LABELS,
  calendarDates,
  captionForCopy,
  clipProgress,
  DEFAULT_NEW_THEME,
  emptyPosterLines,
  estimateVideoCost,
  formatDateTime,
  formatRupiah,
  fromDatetimeLocalValue,
  GROUP_SCENE_OPTIONS,
  headlineText,
  linesFromSuggestion,
  MAX_GROUP_EXTRAS,
  MAX_PHOTOS,
  MAX_POSTER_LINES,
  nextMonthValue,
  POSTS_PER_WEEK_OPTIONS,
  parseHashtags,
  photoOptionsForProduct,
  photosForContentType,
  posterColors,
  replacePhotoUrl,
  type SceneDraft,
  STATUS_LABELS,
  STATUS_TONE,
  scenesFromStoryboard,
  THEME_LABELS,
  themeLabel,
  toDatetimeLocalValue,
  toggleGroupProduct,
  togglePhotoUrl,
  totalPages,
  VIDEO_DURATION_OPTIONS,
} from "./utils";
