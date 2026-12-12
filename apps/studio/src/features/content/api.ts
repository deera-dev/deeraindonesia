import { supabase } from "@deera/shared/lib/supabase";
import {
  type CaptionRequest,
  type CaptionResult,
  type ContentPostEdit,
  type ContentPostPage,
  type ContentPostSchedule,
  captionResultSchema,
  contentPostsResponseSchema,
  type NewContentPost,
  type ProductOption,
  productOptionsResponseSchema,
} from "./schema";
import { captionThemeFor, PAGE_SIZE, PRODUCT_SEARCH_LIMIT, sanitizeSearch } from "./utils";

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

const CAPTION_ERROR = "Gagal membuat caption AI. Coba lagi sebentar lagi.";

async function functionErrorMessage(error: unknown): Promise<string | null> {
  const context = (error as { context?: unknown } | null)?.context;
  if (!(context instanceof Response)) return null;
  try {
    const body = (await context.json()) as { error?: unknown };
    return typeof body.error === "string" ? body.error : null;
  } catch {
    return null;
  }
}

export async function generateCaption(req: CaptionRequest): Promise<CaptionResult> {
  const { data, error } = await supabase.functions.invoke("studio-ai-text", {
    body: {
      action: "caption",
      input: {
        productKode: req.productKode,
        theme: captionThemeFor(req.theme),
        contentType: req.contentType,
        extraNotes: req.extraNotes?.trim() || undefined,
      },
    },
  });
  if (error) throw new Error((await functionErrorMessage(error)) ?? CAPTION_ERROR);
  const parsed = captionResultSchema.safeParse(data?.data);
  if (!parsed.success) throw new Error(CAPTION_ERROR);
  return parsed.data;
}

export async function searchProducts(search: string): Promise<ProductOption[]> {
  let query = supabase
    .from("products")
    .select("kode, nama, image, detail, warna_images")
    .order("created_at", { ascending: false })
    .limit(PRODUCT_SEARCH_LIMIT);
  const term = sanitizeSearch(search);
  if (term) query = query.or(`kode.ilike.%${term}%,nama.ilike.%${term}%`);
  const { data, error } = await query;
  if (error) throw error;
  return productOptionsResponseSchema.parse(data ?? []);
}

export async function createContentPost(post: NewContentPost): Promise<void> {
  const caption = post.caption.trim();
  if (!caption) throw new Error("Caption tidak boleh kosong.");
  if (post.imageUrls.length === 0) throw new Error("Pilih minimal satu foto.");
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase.from("content_posts").insert({
    product_kode: post.productKode,
    image_urls: post.imageUrls,
    content_type: post.contentType,
    theme: post.theme,
    caption,
    hashtags: post.hashtags,
    extra_notes: post.extraNotes.trim() || null,
    status: "draft",
    created_by_email: auth.user?.email ?? null,
  });
  if (error) throw error;
}
