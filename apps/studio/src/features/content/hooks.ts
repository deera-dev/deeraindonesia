import {
  useContentPostsQuery,
  useDeleteContentPostMutation,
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

export type { ContentPost } from "./schema";
export {
  CONTENT_TYPE_LABELS,
  captionForCopy,
  formatDateTime,
  fromDatetimeLocalValue,
  parseHashtags,
  STATUS_LABELS,
  STATUS_TONE,
  themeLabel,
  toDatetimeLocalValue,
  totalPages,
} from "./utils";
