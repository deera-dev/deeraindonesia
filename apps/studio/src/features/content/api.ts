import { z } from "zod";
import { invokeAction, okResponseSchema } from "../../shared/lib/edgeFunction";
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
  type VideoMotionRequest,
  type VideoMotionResult,
  type VideoStartRequest,
  type VideoStatusResult,
  videoMotionResultSchema,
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
  totalPages,
} from "./utils";

const contentPostPageSchema = z.object({ posts: contentPostsResponseSchema, total: z.number() });

export function fetchContentPosts(params: {
  search: string;
  page: number;
}): Promise<ContentPostPage> {
  return invokeAction(
    "studio-data",
    "contentPosts",
    { search: sanitizeSearch(params.search), page: params.page, pageSize: PAGE_SIZE },
    contentPostPageSchema,
    "Daftar konten gagal dimuat. Coba muat ulang halaman.",
  );
}

/** The newest posts of up to maxPages pages. Fewer posts than the total means older ones are left. */
export async function fetchContentPostPages(params: {
  search: string;
  maxPages: number;
}): Promise<ContentPostPage> {
  const { search, maxPages } = params;
  const first = await fetchContentPosts({ search, page: 0 });
  const count = Math.min(maxPages, totalPages(first.total));
  const rest = await Promise.all(
    Array.from({ length: count - 1 }, (_, i) => fetchContentPosts({ search, page: i + 1 })),
  );
  // A post made while loading shifts the pages, so the same post can come twice.
  const byId = new Map([first, ...rest].flatMap((p) => p.posts).map((post) => [post.id, post]));
  return { posts: [...byId.values()], total: first.total };
}

async function updateUnpublished(input: Record<string, unknown>): Promise<void> {
  await invokeAction(
    "studio-data",
    "updatePost",
    input,
    okResponseSchema,
    "Konten gagal disimpan. Coba lagi.",
  );
}

export async function updateContentPost({ id, caption, hashtags }: ContentPostEdit) {
  if (!caption.trim()) throw new Error("Caption tidak boleh kosong.");
  await updateUnpublished({ id, caption, hashtags });
}

export async function scheduleContentPost({ id, scheduledAt }: ContentPostSchedule) {
  await updateUnpublished({ id, scheduledAt });
}

export async function deleteContentPost(id: string): Promise<void> {
  await invokeAction(
    "studio-data",
    "deletePost",
    { id },
    okResponseSchema,
    "Konten gagal dihapus. Coba lagi.",
  );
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
      additionalProductKodes: req.additionalProductKodes?.length
        ? req.additionalProductKodes
        : undefined,
    },
    captionResultSchema,
    CAPTION_ERROR,
  );
}

export function searchProducts(search: string): Promise<ProductOption[]> {
  return invokeAction(
    "studio-data",
    "contentProducts",
    { search: sanitizeSearch(search), limit: PRODUCT_SEARCH_LIMIT },
    productOptionsResponseSchema,
    "Daftar produk gagal dimuat. Coba lagi.",
  );
}

export async function createContentPost(post: NewContentPost): Promise<void> {
  const caption = post.caption.trim();
  if (!caption) throw new Error("Caption tidak boleh kosong.");
  if (post.imageUrls.length === 0) throw new Error("Pilih minimal satu foto.");
  await invokeAction(
    "studio-data",
    "createPost",
    {
      productKode: post.productKode,
      imageUrls: post.imageUrls,
      contentType: post.contentType,
      theme: post.theme,
      caption,
      hashtags: post.hashtags,
      extraNotes: post.extraNotes,
      scheduledAt: post.scheduledAt ?? null,
      videoUrl: post.videoUrl ?? null,
    },
    okResponseSchema,
    "Konten gagal disimpan. Coba lagi.",
  );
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

export function suggestVideoMotion(req: VideoMotionRequest): Promise<VideoMotionResult> {
  return invokeAction(
    "studio-ai-text",
    "videoMotion",
    {
      productKode: req.productKode,
      durationSeconds: req.durationSeconds,
      extraNotes: req.extraNotes?.trim() || undefined,
    },
    videoMotionResultSchema,
    "Saran gerakan gagal dibuat. Coba lagi, atau tulis sendiri dulu.",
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
  const products = await invokeAction(
    "studio-data",
    "calendarProducts",
    { limit: CALENDAR_PRODUCT_LIMIT },
    calendarProductsSchema,
    "Daftar produk gagal dimuat. Coba lagi.",
  );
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
