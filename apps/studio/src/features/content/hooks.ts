import {
  useContentPostsQuery,
  useCreateContentPostMutation,
  useCreatePosterMutation,
  useDeleteContentPostMutation,
  useGenerateCaptionMutation,
  useProductSearchQuery,
  useScheduleContentPostMutation,
  useSuggestHeadlineMutation,
  useUpdateContentPostMutation,
} from "./queries";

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

export function useSuggestHeadline() {
  const m = useSuggestHeadlineMutation();
  return { suggest: m.mutateAsync, suggesting: m.isPending };
}

export function useCreatePoster() {
  const m = useCreatePosterMutation();
  return { createPoster: m.mutateAsync, creating: m.isPending };
}

export type {
  ContentPost,
  ContentType,
  PhotoOption,
  PosterLineDraft,
  ProductOption,
} from "./schema";
export {
  buildPosterRequest,
  CONTENT_TYPE_LABELS,
  captionForCopy,
  DEFAULT_NEW_THEME,
  emptyPosterLines,
  formatDateTime,
  fromDatetimeLocalValue,
  linesFromSuggestion,
  MAX_PHOTOS,
  MAX_POSTER_LINES,
  parseHashtags,
  photoOptionsForProduct,
  photosForContentType,
  posterColors,
  STATUS_LABELS,
  STATUS_TONE,
  THEME_LABELS,
  themeLabel,
  toDatetimeLocalValue,
  togglePhotoUrl,
  totalPages,
} from "./utils";
