import {
  useContentPostsQuery,
  useCreateContentPostMutation,
  useDeleteContentPostMutation,
  useGenerateCaptionMutation,
  useProductSearchQuery,
  useScheduleContentPostMutation,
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

export type { ContentPost, ContentType, PhotoOption, ProductOption } from "./schema";
export {
  CONTENT_TYPE_LABELS,
  captionForCopy,
  DEFAULT_NEW_THEME,
  formatDateTime,
  fromDatetimeLocalValue,
  MAX_PHOTOS,
  parseHashtags,
  photoOptionsForProduct,
  photosForContentType,
  STATUS_LABELS,
  STATUS_TONE,
  THEME_LABELS,
  themeLabel,
  toDatetimeLocalValue,
  togglePhotoUrl,
  totalPages,
} from "./utils";
