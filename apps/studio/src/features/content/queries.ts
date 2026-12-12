import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteContentPost,
  fetchContentPosts,
  scheduleContentPost,
  updateContentPost,
} from "./api";

export const contentKeys = {
  all: ["content-posts"] as const,
  list: (search: string, page: number) => ["content-posts", "list", search, page] as const,
};

export function useContentPostsQuery(search: string, page: number) {
  return useQuery({
    queryKey: contentKeys.list(search, page),
    queryFn: () => fetchContentPosts({ search, page }),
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
