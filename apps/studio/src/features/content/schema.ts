import { z } from "zod";

export const contentStatusSchema = z.enum(["draft", "scheduled", "published", "failed"]);
export const contentTypeSchema = z.enum(["feed_single", "carousel", "reel"]);

export const contentPostSchema = z.object({
  id: z.string(),
  product_kode: z.string(),
  image_urls: z.array(z.string()),
  content_type: contentTypeSchema,
  theme: z.string().nullable(),
  caption: z.string(),
  hashtags: z.array(z.string()),
  scheduled_at: z.string().nullable(),
  status: contentStatusSchema,
  published_at: z.string().nullable(),
  error_message: z.string().nullable(),
  created_at: z.string(),
});

export const contentPostsResponseSchema = z.array(contentPostSchema);

export const productOptionSchema = z.object({
  kode: z.string(),
  image: z.string().nullable(),
  detail: z.array(z.string()).nullable().catch(null),
  warna_images: z
    .record(z.string(), z.object({ image: z.string().nullish() }).passthrough().nullable())
    .nullable()
    .catch(null),
});

export const productOptionsResponseSchema = z.array(productOptionSchema);

export const captionResultSchema = z.object({
  caption: z.string().min(1),
  hashtags: z.array(z.string()),
});

export type ContentStatus = z.infer<typeof contentStatusSchema>;
export type ContentType = z.infer<typeof contentTypeSchema>;
export type ContentPost = z.infer<typeof contentPostSchema>;
export type CaptionResult = z.infer<typeof captionResultSchema>;
export type ProductOption = z.infer<typeof productOptionSchema>;

export interface ContentPostPage {
  posts: ContentPost[];
  total: number;
}

export interface ContentPostEdit {
  id: string;
  caption: string;
  hashtags: string[];
}

export interface ContentPostSchedule {
  id: string;
  scheduledAt: string | null;
}

export interface CaptionRequest {
  productKode: string;
  theme: string | null;
  contentType: ContentType;
  extraNotes?: string;
  /** The other products in a group photo. The caption then tells one shared moment. */
  additionalProductKodes?: string[];
}

export interface PhotoOption {
  label: string;
  url: string;
}

export interface NewContentPost {
  productKode: string;
  imageUrls: string[];
  contentType: ContentType;
  theme: string;
  caption: string;
  hashtags: string[];
  extraNotes: string;
  scheduledAt?: string;
  videoUrl?: string;
}

export const calendarProductSchema = z.object({ kode: z.string(), image: z.string() });
export const calendarProductsSchema = z.array(calendarProductSchema);
export type CalendarProduct = z.infer<typeof calendarProductSchema>;

export interface CalendarItem {
  productKode: string;
  imageUrl: string;
  theme: string;
  scheduledAt: string;
}

export interface CalendarProgress {
  done: number;
  total: number;
}

export interface CalendarResult {
  created: number;
  failed: { productKode: string; scheduledAt: string; error: string }[];
}

export const posterResultSchema = z.object({ url: z.string() });
export type PosterResult = z.infer<typeof posterResultSchema>;

export interface PosterLineDraft {
  text: string;
  script: boolean;
}

export interface PosterRequest {
  photoUrl: string;
  headline: PosterLineDraft[];
  subtitle?: string;
  productCode?: string;
  colors: string[];
  bottomCaption?: string;
}

export const headlineResultSchema = z.object({
  headline: z.array(z.object({ text: z.string(), script: z.boolean() })).min(1),
  subtitle: z.string().optional(),
  bottomCaption: z.string().optional(),
});
export type HeadlineResult = z.infer<typeof headlineResultSchema>;

export const bottomCaptionResultSchema = z.object({ bottomCaption: z.string().min(1) });
export type BottomCaptionResult = z.infer<typeof bottomCaptionResultSchema>;

export const videoMotionResultSchema = z.object({ motionPrompt: z.string().min(1) });
export type VideoMotionResult = z.infer<typeof videoMotionResultSchema>;

export interface VideoMotionRequest {
  productKode: string;
  durationSeconds: number;
  extraNotes?: string;
}

export interface BottomCaptionRequest {
  productKode: string;
  theme: string | null;
  extraNotes?: string;
  headlineText?: string;
}

export const storyboardResultSchema = z.object({
  scenes: z.array(z.object({ label: z.string(), sceneIdea: z.string() })).min(1),
});
export type StoryboardResult = z.infer<typeof storyboardResultSchema>;

export interface StoryboardRequest {
  productKode: string;
  theme: string | null;
  extraNotes?: string;
  sceneCount: number;
}

export interface GroupStoryboardRequest {
  productKodes: string[];
  theme: string | null;
  extraNotes?: string;
  sceneCount: number;
}

export interface HeadlineRequest {
  productKode: string;
  theme: string | null;
  extraNotes?: string;
}

export const clipJobSchema = z.object({
  requestId: z.string(),
  sourceUrl: z.string(),
  status: z.enum(["queued", "processing", "completed", "failed"]),
  clipUrl: z.string().nullable(),
  errorMessage: z.string().nullable().optional(),
});
export const videoStartSchema = z.object({ clipJobs: z.array(clipJobSchema) });
export const videoStatusSchema = z.object({
  videoStatus: z.enum(["processing", "completed", "failed"]),
  videoUrl: z.string().nullable(),
  errorMessage: z.string().nullable(),
  clipJobs: z.array(clipJobSchema),
  mergeRequestId: z.string().nullable(),
});
export type ClipJob = z.infer<typeof clipJobSchema>;
export type VideoStatusResult = z.infer<typeof videoStatusSchema>;

export interface VideoStartRequest {
  sourceImageUrls: string[];
  prompt: string;
  durationPerClipSeconds: number;
}

export const instagramStatusSchema = z.object({
  configured: z.boolean(),
  accountMasked: z.string().nullable(),
});
export type InstagramStatus = z.infer<typeof instagramStatusSchema>;

export const instagramPublishSchema = z.object({
  status: z.enum(["published", "processing"]),
  mediaId: z.string().optional(),
  containerId: z.string().optional(),
});
export type InstagramPublish = z.infer<typeof instagramPublishSchema>;
