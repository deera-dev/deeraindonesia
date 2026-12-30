import type {
  CalendarItem,
  CalendarProduct,
  ContentPost,
  ContentStatus,
  ContentType,
  PhotoOption,
  PosterLineDraft,
  PosterRequest,
  ProductOption,
} from "./schema";

/** The most the server gives per page. */
export const PAGE_SIZE = 50;

/**
 * The server sorts by creation date and can't filter by status, so an old post that is due today
 * can be on any page. All pages are loaded up to this many, then on request.
 */
export const PAGES_AT_ONCE = 10;

const pad = (n: number) => String(n).padStart(2, "0");

export const THEME_LABELS: Record<string, string> = {
  brand_awareness: "Brand Awareness / Cerita",
  produk_highlight: "Highlight Produk",
  tips_styling: "Tips & Styling",
  brand_story: "Balik Layar / Brand",
  promo: "Promo / CTA",
};

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  feed_single: "Feed 1 foto",
  carousel: "Feed carousel",
  reel: "Reel",
};

export const STATUS_LABELS: Record<ContentStatus, string> = {
  draft: "Draft",
  scheduled: "Dijadwalkan",
  published: "Diposting",
  failed: "Gagal",
};

type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

export const STATUS_TONE: Record<ContentStatus, StatusTone> = {
  draft: "neutral",
  scheduled: "info",
  published: "success",
  failed: "danger",
};

export function themeLabel(theme: string | null): string | null {
  return theme ? (THEME_LABELS[theme] ?? theme) : null;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Short day and time for a row, e.g. "Sen 4 Jan, 09.00". */
export function formatPostTime(iso: string): string {
  const d = new Date(iso);
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("id-ID", o);
  const day = `${part({ weekday: "short" })} ${part({ day: "numeric", month: "short" })}`;
  return `${day}, ${pad(d.getHours())}.${pad(d.getMinutes())}`;
}

export type PostGroupKey = "today" | "late" | "failed" | "upcoming" | "draft" | "published";

export const POST_GROUP_LABELS: Record<PostGroupKey, string> = {
  today: "Hari ini",
  late: "Terlewat",
  failed: "Gagal diposting",
  upcoming: "Terjadwal",
  draft: "Draft",
  published: "Sudah diposting",
};

function postGroup(post: ContentPost, now: Date): PostGroupKey {
  if (post.status === "published" || post.status === "failed") return post.status;
  if (post.status !== "scheduled" || !post.scheduled_at) return "draft";
  const at = new Date(post.scheduled_at);
  if (at.toDateString() === now.toDateString()) return "today";
  return at < now ? "late" : "upcoming";
}

/** Sorts posts into a to-do list: today first, the finished ones last. Empty groups are left out. */
export function groupPosts(
  posts: ContentPost[],
  now: Date,
): { key: PostGroupKey; posts: ContentPost[] }[] {
  return (Object.keys(POST_GROUP_LABELS) as PostGroupKey[])
    .map((key) => {
      const list = posts.filter((p) => postGroup(p, now) === key);
      if (key === "published") {
        list.sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""));
      } else if (key !== "draft") {
        list.sort((a, b) => (a.scheduled_at ?? "").localeCompare(b.scheduled_at ?? ""));
      }
      return { key, posts: list };
    })
    .filter((g) => g.posts.length > 0);
}

export function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDatetimeLocalValue(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

export function parseHashtags(text: string): string[] {
  return text.split(/\s+/).filter((h) => h.startsWith("#") && h.length > 1);
}

export function captionForCopy(post: Pick<ContentPost, "caption" | "hashtags">): string {
  return [post.caption, post.hashtags.join(" ")].filter(Boolean).join("\n\n");
}

export function sanitizeSearch(raw: string): string {
  return raw.replace(/[,()%*\\]/g, "").trim();
}

export function totalPages(total: number): number {
  return Math.max(1, Math.ceil(total / PAGE_SIZE));
}

export const DEFAULT_CAPTION_THEME = "produk_highlight";

export function captionThemeFor(theme: string | null): string {
  return theme && theme in THEME_LABELS ? theme : DEFAULT_CAPTION_THEME;
}

export const MAX_PHOTOS = 10;
export const DEFAULT_NEW_THEME = "brand_awareness";
export const PRODUCT_SEARCH_LIMIT = 30;

export function photoOptionsForProduct(product: ProductOption): PhotoOption[] {
  const options: PhotoOption[] = [];
  if (product.image) options.push({ label: "Utama", url: product.image });
  (product.detail ?? []).forEach((url, i) => {
    options.push({ label: `Detail ${i + 1}`, url });
  });
  for (const [warna, value] of Object.entries(product.warna_images ?? {})) {
    if (value?.image) options.push({ label: `Warna ${warna}`, url: value.image });
  }
  return options.filter((o, i) => options.findIndex((x) => x.url === o.url) === i);
}

export function allowsManyPhotos(contentType: ContentType): boolean {
  return contentType === "carousel" || contentType === "reel";
}

export function togglePhotoUrl(urls: string[], url: string, contentType: ContentType): string[] {
  if (!allowsManyPhotos(contentType)) return urls[0] === url && urls.length === 1 ? [] : [url];
  if (urls.includes(url)) return urls.filter((u) => u !== url);
  if (urls.length >= MAX_PHOTOS) return urls;
  return [...urls, url];
}

export function photosForContentType(urls: string[], contentType: ContentType): string[] {
  return allowsManyPhotos(contentType) ? urls : urls.slice(0, 1);
}

export const MAX_POSTER_LINES = 3;

export function emptyPosterLines(): PosterLineDraft[] {
  return [
    { text: "", script: false },
    { text: "", script: true },
    { text: "", script: false },
  ];
}

export function linesFromSuggestion(headline: PosterLineDraft[]): PosterLineDraft[] {
  return emptyPosterLines().map((empty, i) => headline[i] ?? { ...empty, script: false });
}

export function headlineText(lines: PosterLineDraft[]): string {
  return lines
    .map((l) => l.text.trim())
    .filter(Boolean)
    .join(" ");
}

export function replacePhotoUrl(photos: string[], from: string, to: string): string[] {
  if (from === to) return photos;
  if (photos.includes(to)) return photos.filter((u) => u !== from);
  return photos.map((u) => (u === from ? to : u));
}

export interface SceneDraft {
  label?: string;
  scene: string;
}

export function scenesFromStoryboard(
  photos: string[],
  scenes: { label: string; sceneIdea: string }[],
  current: Record<string, SceneDraft>,
): Record<string, SceneDraft> {
  const next = { ...current };
  photos.forEach((url, i) => {
    const s = scenes[i];
    if (s) next[url] = { label: s.label, scene: s.sceneIdea };
  });
  return next;
}

export const MAX_GROUP_EXTRAS = 4;
export const GROUP_SCENE_OPTIONS = [1, 2, 3, 4, 5, 6];

export function toggleGroupProduct<T extends { kode: string }>(
  extras: T[],
  product: T,
  mainKode: string,
): T[] {
  if (product.kode === mainKode) return extras;
  if (extras.some((p) => p.kode === product.kode)) {
    return extras.filter((p) => p.kode !== product.kode);
  }
  if (extras.length >= MAX_GROUP_EXTRAS) return extras;
  return [...extras, product];
}

/** The other products shown in the group photos that are still picked. */
export function groupKodesOf(photos: string[], groups: Record<string, string[]>): string[] {
  return [...new Set(photos.flatMap((url) => groups[url] ?? []))].slice(0, MAX_GROUP_EXTRAS);
}

export const INSTAGRAM_POLL_MS = 5000;

export function posterColors(product: ProductOption): string[] {
  return Object.keys(product.warna_images ?? {}).filter((w) => w.trim() && w !== "_");
}

export function buildPosterRequest(input: {
  photoUrl: string;
  lines: PosterLineDraft[];
  subtitle: string;
  productCode: string | null;
  colors: string[];
  bottomCaption: string;
}): PosterRequest {
  return {
    photoUrl: input.photoUrl,
    headline: input.lines
      .map((l) => ({ text: l.text.trim(), script: l.script }))
      .filter((l) => l.text),
    subtitle: input.subtitle.trim() || undefined,
    productCode: input.productCode ?? undefined,
    colors: input.colors,
    bottomCaption: input.bottomCaption.trim() || undefined,
  };
}

export const CALENDAR_PRODUCT_LIMIT = 30;
export const POSTS_PER_WEEK_OPTIONS = [1, 2, 3, 4, 5];
const WEEKDAY_PATTERN: Record<number, number[]> = {
  1: [2],
  2: [1, 4],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
};
const THEME_ROTATION = [
  "brand_awareness",
  "tips_styling",
  "produk_highlight",
  "brand_story",
  "brand_awareness",
  "promo",
];

export function calendarDates(month: string, postsPerWeek: number): string[] {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return [];
  const year = Number(match[1]);
  const monthIndex = Number(match[2]);
  const pattern = WEEKDAY_PATTERN[postsPerWeek] ?? WEEKDAY_PATTERN[3] ?? [];
  const lastDay = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
  const dates: string[] = [];
  for (let day = 1; day <= lastDay; day++) {
    const weekday = new Date(Date.UTC(year, monthIndex - 1, day)).getUTCDay();
    const mondayIndexed = weekday === 0 ? 6 : weekday - 1;
    if (pattern.includes(mondayIndexed)) {
      dates.push(`${year}-${pad(monthIndex)}-${pad(day)}T09:00:00+07:00`);
    }
  }
  return dates;
}

export function planCalendar(dates: string[], products: CalendarProduct[]): CalendarItem[] {
  if (products.length === 0) return [];
  return dates.map((scheduledAt, i) => {
    const product = products[i % products.length] as CalendarProduct;
    return {
      productKode: product.kode,
      imageUrl: product.image,
      theme: THEME_ROTATION[i % THEME_ROTATION.length] as string,
      scheduledAt,
    };
  });
}

export function nextMonthValue(now: Date = new Date()): string {
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}`;
}

export const VIDEO_COST_PER_SECOND = 2005;
/** Estimate for one text answer of about 850 tokens in and 150 out. */
export const MOTION_COST = 100;
export const VIDEO_DURATION_OPTIONS = [3, 5, 7, 10];
export const VIDEO_POLL_MS = 5000;

export function estimateVideoCost(clips: number, secondsPerClip: number): number {
  return clips * secondsPerClip * VIDEO_COST_PER_SECOND;
}

export function clipProgress(jobs: { status: string }[]): { done: number; total: number } {
  return { done: jobs.filter((j) => j.status === "completed").length, total: jobs.length };
}

export function formatRupiah(value: number): string {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

export type NewPostDraft = {
  hasProduct: boolean;
  photoCount: number;
  contentType: ContentType;
  hasVideo: boolean;
};

export function newPostMissing(draft: NewPostDraft): string[] {
  const missing: string[] = [];
  if (!draft.hasProduct) return ["produk"];
  if (draft.photoCount === 0) missing.push("foto");
  if (draft.contentType === "reel" && !draft.hasVideo) missing.push("video Reel");
  return missing;
}
