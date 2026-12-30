import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  checkInstagramPublish,
  checkVideo,
  createContentPost,
  createPoster,
  deleteContentPost,
  fetchContentPostPages,
  fetchInstagramStatus,
  generateCalendar,
  generateCaption,
  publishToInstagram,
  scheduleContentPost,
  searchProducts,
  startVideo,
  suggestBottomCaption,
  suggestGroupStoryboard,
  suggestHeadline,
  suggestStoryboard,
  suggestVideoMotion,
  updateContentPost,
} from "./api";
import type { CalendarProgress } from "./schema";

export const contentKeys = {
  all: ["content-posts"] as const,
  list: (search: string, maxPages: number) => ["content-posts", "list", search, maxPages] as const,
};

export const productSearchKeys = {
  list: (search: string) => ["content-products", search] as const,
};

export function useContentPostsQuery(search: string, maxPages: number) {
  return useQuery({
    queryKey: contentKeys.list(search, maxPages),
    queryFn: () => fetchContentPostPages({ search, maxPages }),
    placeholderData: keepPreviousData,
  });
}

function useContentMutation<T>(mutationFn: (input: T) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: contentKeys.all }),
  });
}

export const useUpdateContentPostMutation = () => useContentMutation(updateContentPost);
export const useScheduleContentPostMutation = () => useContentMutation(scheduleContentPost);
export const useDeleteContentPostMutation = () => useContentMutation(deleteContentPost);

export const useGenerateCaptionMutation = () => useMutation({ mutationFn: generateCaption });
export const useCreateContentPostMutation = () => useContentMutation(createContentPost);

export function useProductSearchQuery(search: string, enabled = true) {
  return useQuery({
    queryKey: productSearchKeys.list(search),
    queryFn: () => searchProducts(search),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreatePosterMutation() {
  return useMutation({ mutationFn: createPoster });
}

export function useSuggestBottomCaptionMutation() {
  return useMutation({ mutationFn: suggestBottomCaption });
}

export function useSuggestGroupStoryboardMutation() {
  return useMutation({ mutationFn: suggestGroupStoryboard });
}

export function useSuggestVideoMotionMutation() {
  return useMutation({ mutationFn: suggestVideoMotion });
}

export function useSuggestStoryboardMutation() {
  return useMutation({ mutationFn: suggestStoryboard });
}

export function useSuggestHeadlineMutation() {
  return useMutation({ mutationFn: suggestHeadline });
}

export function useGenerateCalendarMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      month: string;
      postsPerWeek: number;
      onProgress: (progress: CalendarProgress) => void;
    }) => generateCalendar(input, input.onProgress),
    onSettled: () => queryClient.invalidateQueries({ queryKey: contentKeys.all }),
  });
}

export function useStartVideoMutation() {
  return useMutation({ mutationFn: startVideo });
}

export function useCheckVideoMutation() {
  return useMutation({ mutationFn: checkVideo });
}

export function useInstagramStatusQuery() {
  return useQuery({
    queryKey: ["instagram-status"] as const,
    queryFn: fetchInstagramStatus,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}

function refreshWhenPublished(queryClient: ReturnType<typeof useQueryClient>) {
  return {
    onSuccess: (result: { status: string }) => {
      if (result.status === "published") {
        return queryClient.invalidateQueries({ queryKey: contentKeys.all });
      }
    },
    onError: () => queryClient.invalidateQueries({ queryKey: contentKeys.all }),
  };
}

export function usePublishToInstagramMutation() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: publishToInstagram, ...refreshWhenPublished(queryClient) });
}

export function useCheckInstagramPublishMutation() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: checkInstagramPublish, ...refreshWhenPublished(queryClient) });
}
