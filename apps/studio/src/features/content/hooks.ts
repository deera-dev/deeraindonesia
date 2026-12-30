import { useProducts } from "@deera/shared/features/products/hooks";
import { useEffect, useRef, useState } from "react";
import {
  useCheckInstagramPublishMutation,
  useCheckVideoMutation,
  useContentPostsQuery,
  useCreateContentPostMutation,
  useCreatePosterMutation,
  useDeleteContentPostMutation,
  useGenerateCalendarMutation,
  useGenerateCaptionMutation,
  useInstagramStatusQuery,
  useProductSearchQuery,
  usePublishToInstagramMutation,
  useScheduleContentPostMutation,
  useStartVideoMutation,
  useSuggestBottomCaptionMutation,
  useSuggestGroupStoryboardMutation,
  useSuggestHeadlineMutation,
  useSuggestStoryboardMutation,
  useSuggestVideoMotionMutation,
  useUpdateContentPostMutation,
} from "./queries";
import type {
  CalendarProgress,
  CalendarResult,
  ClipJob,
  ProductOption,
  VideoStartRequest,
} from "./schema";
import { INSTAGRAM_POLL_MS, PAGES_AT_ONCE, posterColors, VIDEO_POLL_MS } from "./utils";

export function useContentPosts(search: string, maxPages: number = PAGES_AT_ONCE) {
  const { data, isLoading, isFetching, error } = useContentPostsQuery(search, maxPages);
  return {
    posts: data?.posts ?? [],
    total: data?.total ?? 0,
    loading: isLoading,
    fetching: isFetching,
    error,
  };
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

/** All colours of the product. Until they load, only the ones that have a catalog photo. */
export function usePosterColors(product: ProductOption): string[] {
  const { products } = useProducts();
  const warna = products?.find((p) => p.kode === product.kode)?.warna.filter((w) => w.trim());
  return warna?.length ? warna : posterColors(product);
}

export function useProductSearch(search: string) {
  const { data, isLoading, error } = useProductSearchQuery(search);
  return { products: data ?? [], loading: isLoading, error };
}

/** Finds one product by its exact code, for links like /content?produk=D-118-RTW. */
export function useProductByKode(kode: string | null) {
  const { data } = useProductSearchQuery(kode ?? "", !!kode);
  return { product: kode ? (data?.find((p) => p.kode === kode) ?? null) : null };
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

export function useSuggestVideoMotion() {
  const m = useSuggestVideoMotionMutation();
  return { suggestMotion: m.mutateAsync, suggestingMotion: m.isPending };
}

export function useSuggestStoryboard() {
  const m = useSuggestStoryboardMutation();
  return { suggestStoryboard: m.mutateAsync, suggestingStoryboard: m.isPending };
}

export function useSuggestGroupStoryboard() {
  const m = useSuggestGroupStoryboardMutation();
  return { suggestGroup: m.mutateAsync, suggestingGroup: m.isPending };
}

export function useInstagramStatus() {
  const { data } = useInstagramStatusQuery();
  return { connected: data?.configured === true };
}

export type InstagramPublishState =
  | { status: "idle" }
  | { status: "processing"; containerId: string }
  | { status: "published" }
  | { status: "failed"; error: string };

export function useInstagramPublish(postId: string, pollMs: number = INSTAGRAM_POLL_MS) {
  const publishMutation = usePublishToInstagramMutation();
  const checkMutation = useCheckInstagramPublishMutation();
  const [state, setState] = useState<InstagramPublishState>({ status: "idle" });
  const check = useRef(checkMutation.mutateAsync);
  check.current = checkMutation.mutateAsync;

  useEffect(() => {
    if (state.status !== "processing") return;
    const timer = setTimeout(async () => {
      try {
        const res = await check.current({ postId, containerId: state.containerId });
        setState(res.status === "published" ? { status: "published" } : { ...state });
      } catch (err) {
        setState({
          status: "failed",
          error: err instanceof Error ? err.message : "Publish ke Instagram gagal.",
        });
      }
    }, pollMs);
    return () => clearTimeout(timer);
  }, [state, postId, pollMs]);

  async function publish() {
    try {
      const res = await publishMutation.mutateAsync(postId);
      setState(
        res.status === "processing" && res.containerId
          ? { status: "processing", containerId: res.containerId }
          : { status: "published" },
      );
    } catch (err) {
      setState({
        status: "failed",
        error: err instanceof Error ? err.message : "Publish ke Instagram gagal.",
      });
    }
  }

  return { state, publish, publishing: publishMutation.isPending };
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
  formatPostTime,
  formatRupiah,
  fromDatetimeLocalValue,
  GROUP_SCENE_OPTIONS,
  groupKodesOf,
  groupPosts,
  headlineText,
  linesFromSuggestion,
  MAX_GROUP_EXTRAS,
  MAX_PHOTOS,
  MAX_POSTER_LINES,
  MOTION_COST,
  type NewPostDraft,
  newPostMissing,
  nextMonthValue,
  PAGES_AT_ONCE,
  POST_GROUP_LABELS,
  POSTS_PER_WEEK_OPTIONS,
  type PostGroupKey,
  parseHashtags,
  photoOptionsForProduct,
  photosForContentType,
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
  VIDEO_DURATION_OPTIONS,
} from "./utils";
