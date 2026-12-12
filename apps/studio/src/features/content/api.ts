import { supabase } from "@deera/shared/lib/supabase";
import {
  type ContentPostEdit,
  type ContentPostPage,
  type ContentPostSchedule,
  contentPostsResponseSchema,
} from "./schema";
import { PAGE_SIZE, sanitizeSearch } from "./utils";

const POST_COLUMNS =
  "id, product_kode, image_urls, content_type, theme, caption, hashtags, scheduled_at, status, published_at, error_message, created_at";

const PUBLISHED_ERROR = "Konten yang sudah diterbitkan tidak bisa diubah atau dihapus.";

export async function fetchContentPosts(params: {
  search: string;
  page: number;
}): Promise<ContentPostPage> {
  let query = supabase
    .from("content_posts")
    .select(POST_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false });
  const term = sanitizeSearch(params.search);
  if (term) query = query.ilike("product_kode", `%${term}%`);
  const from = params.page * PAGE_SIZE;
  const { data, error, count } = await query.range(from, from + PAGE_SIZE - 1);
  if (error) throw error;
  return { posts: contentPostsResponseSchema.parse(data ?? []), total: count ?? 0 };
}

async function updateUnpublished(id: string, patch: Record<string, unknown>): Promise<void> {
  const { data, error } = await supabase
    .from("content_posts")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .neq("status", "published")
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) throw new Error(PUBLISHED_ERROR);
}

export async function updateContentPost({ id, caption, hashtags }: ContentPostEdit) {
  if (!caption.trim()) throw new Error("Caption tidak boleh kosong.");
  await updateUnpublished(id, { caption, hashtags });
}

export async function scheduleContentPost({ id, scheduledAt }: ContentPostSchedule) {
  await updateUnpublished(id, {
    scheduled_at: scheduledAt,
    status: scheduledAt ? "scheduled" : "draft",
  });
}

export async function deleteContentPost(id: string): Promise<void> {
  const { data, error } = await supabase
    .from("content_posts")
    .delete()
    .eq("id", id)
    .neq("status", "published")
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) throw new Error(PUBLISHED_ERROR);
}
