import { supabase } from "@deera/shared/lib/supabase";
import { invokeAction } from "../../shared/lib/edgeFunction";
import {
  type BottomCaptionRequest,
  type BottomCaptionResult,
  bottomCaptionResultSchema,
  type CalendarProgress,
  type CalendarResult,
  type CaptionRequest,
  type CaptionResult,
  type ClipJob,
  type ContentPostEdit,
  type ContentPostPage,
  type ContentPostSchedule,
  calendarProductsSchema,
  captionResultSchema,
  contentPostsResponseSchema,
  type GroupStoryboardRequest,
  type HeadlineRequest,
  type HeadlineResult,
  headlineResultSchema,
  type InstagramPublish,
  type InstagramStatus,
  instagramPublishSchema,
  instagramStatusSchema,
  type NewContentPost,
  type PosterRequest,
  type PosterResult,
  type ProductOption,
  posterResultSchema,
  productOptionsResponseSchema,
  type StoryboardRequest,
  type StoryboardResult,
  storyboardResultSchema,
  type VideoStartRequest,
  type VideoStatusResult,
  videoStartSchema,
  videoStatusSchema,
} from "./schema";
import {
  CALENDAR_PRODUCT_LIMIT,
  calendarDates,
  captionThemeFor,
  PAGE_SIZE,
  PRODUCT_SEARCH_LIMIT,
  planCalendar,
  sanitizeSearch,
} from "./utils";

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

export async function generateCaption(req: CaptionRequest): Promise<CaptionResult> {
  return invokeAction(
    "studio-ai-text",
    "caption",
    {
      productKode: req.productKode,
      theme: captionThemeFor(req.theme),
      contentType: req.contentType,
      extraNotes: req.extraNotes?.trim() || undefined,
    },
    captionResultSchema,
    CAPTION_ERROR,
  );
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
    scheduled_at: post.scheduledAt ?? null,
    video_url: post.videoUrl ?? null,
    status: post.scheduledAt ? "scheduled" : "draft",
    created_by_email: auth.user?.email ?? null,
  });
  if (error) throw error;
}

export function createPoster(req: PosterRequest): Promise<PosterResult> {
  return invokeAction(
    "studio-template",
    "poster",
    req,
    posterResultSchema,
    "Poster gagal dibuat. Coba lagi.",
  );
}

export function suggestHeadline(req: HeadlineRequest): Promise<HeadlineResult> {
  return invokeAction(
    "studio-ai-text",
    "headline",
    {
      productKode: req.productKode,
      theme: captionThemeFor(req.theme),
      extraNotes: req.extraNotes?.trim() || undefined,
    },
    headlineResultSchema,
    "Saran judul gagal dibuat. Coba lagi.",
  );
}

export function suggestBottomCaption(req: BottomCaptionRequest): Promise<BottomCaptionResult> {
  return invokeAction(
    "studio-ai-text",
    "bottomCaption",
    {
      productKode: req.productKode,
      theme: captionThemeFor(req.theme),
      extraNotes: req.extraNotes?.trim() || undefined,
      headlineText: req.headlineText?.trim() || undefined,
    },
    bottomCaptionResultSchema,
    "Teks bawah gagal dibuat. Coba lagi.",
  );
}

export function suggestStoryboard(req: StoryboardRequest): Promise<StoryboardResult> {
  return invokeAction(
    "studio-ai-text",
    "storyboard",
    {
      productKode: req.productKode,
      theme: captionThemeFor(req.theme),
      extraNotes: req.extraNotes?.trim() || undefined,
      sceneCount: req.sceneCount,
    },
    storyboardResultSchema,
    "Alur cerita gagal dibuat. Coba lagi.",
  );
}

export function suggestGroupStoryboard(req: GroupStoryboardRequest): Promise<StoryboardResult> {
  return invokeAction(
    "studio-ai-text",
    "groupStoryboard",
    {
      productKodes: req.productKodes,
      theme: captionThemeFor(req.theme),
      extraNotes: req.extraNotes?.trim() || undefined,
      sceneCount: req.sceneCount,
    },
    storyboardResultSchema,
    "Alur cerita gagal dibuat. Coba lagi.",
  );
}

export async function generateCalendar(
  input: { month: string; postsPerWeek: number },
  onProgress: (progress: CalendarProgress) => void = () => {},
): Promise<CalendarResult> {
  const { data, error } = await supabase
    .from("products")
    .select("kode, image")
    .not("image", "is", null)
    .order("created_at", { ascending: false })
    .limit(CALENDAR_PRODUCT_LIMIT);
  if (error) throw error;
  const products = calendarProductsSchema.parse(data ?? []);
  if (products.length === 0) {
    throw new Error(
      "Belum ada produk yang punya foto di katalog, jadi belum ada yang bisa dijadwalkan.",
    );
  }
  const items = planCalendar(calendarDates(input.month, input.postsPerWeek), products);
  const result: CalendarResult = { created: 0, failed: [] };
  onProgress({ done: 0, total: items.length });
  for (const [i, item] of items.entries()) {
    try {
      const caption = await generateCaption({
        productKode: item.productKode,
        theme: item.theme,
        contentType: "feed_single",
      });
      await createContentPost({
        productKode: item.productKode,
        imageUrls: [item.imageUrl],
        contentType: "feed_single",
        theme: item.theme,
        caption: caption.caption,
        hashtags: caption.hashtags,
        extraNotes: "",
        scheduledAt: item.scheduledAt,
      });
      result.created += 1;
    } catch (err) {
      result.failed.push({
        productKode: item.productKode,
        scheduledAt: item.scheduledAt,
        error: err instanceof Error ? err.message : CAPTION_ERROR,
      });
    }
    onProgress({ done: i + 1, total: items.length });
  }
  return result;
}

export async function startVideo(req: VideoStartRequest): Promise<ClipJob[]> {
  const result = await invokeAction(
    "studio-ai-video",
    "start",
    req,
    videoStartSchema,
    "Video gagal dimulai. Coba lagi.",
  );
  return result.clipJobs;
}

export function checkVideo(input: {
  clipJobs: ClipJob[];
  mergeRequestId: string | null;
}): Promise<VideoStatusResult> {
  return invokeAction(
    "studio-ai-video",
    "status",
    input,
    videoStatusSchema,
    "Status video gagal dicek. Coba lagi.",
  );
}

export function fetchInstagramStatus(): Promise<InstagramStatus> {
  return invokeAction(
    "studio-content-publish",
    "status",
    {},
    instagramStatusSchema,
    "Status Instagram gagal dicek.",
  );
}

export function publishToInstagram(postId: string): Promise<InstagramPublish> {
  return invokeAction(
    "studio-content-publish",
    "publish",
    { postId },
    instagramPublishSchema,
    "Publish ke Instagram gagal. Coba lagi.",
  );
}

export function checkInstagramPublish(input: {
  postId: string;
  containerId: string;
}): Promise<InstagramPublish> {
  return invokeAction(
    "studio-content-publish",
    "publishCheck",
    input,
    instagramPublishSchema,
    "Status publish Reel gagal dicek. Coba lagi.",
  );
}
