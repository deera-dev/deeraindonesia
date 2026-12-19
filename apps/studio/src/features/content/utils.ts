import type {
  ContentPost,
  ContentStatus,
  ContentType,
  PhotoOption,
  PosterLineDraft,
  PosterRequest,
  ProductOption,
} from "./schema";

export const PAGE_SIZE = 10;

export const THEME_LABELS: Record<string, string> = {
  brand_awareness: "Brand Awareness / Cerita",
  produk_highlight: "Highlight Produk",
  tips_styling: "Tips & Styling",
  brand_story: "Balik Layar / Brand",
  promo: "Promo / CTA",
};

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  feed_single: "Feed — 1 Foto",
  carousel: "Feed — Carousel",
  reel: "Reel",
};

export const STATUS_LABELS: Record<ContentStatus, string> = {
  draft: "Draft",
  scheduled: "Dijadwalkan",
  published: "Diterbitkan",
  failed: "Gagal",
};

export const STATUS_TONE: Record<ContentStatus, "success" | "gold" | "danger" | "muted"> = {
  draft: "muted",
  scheduled: "gold",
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

export function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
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

export function togglePhotoUrl(urls: string[], url: string, contentType: ContentType): string[] {
  if (contentType !== "carousel") return urls[0] === url && urls.length === 1 ? [] : [url];
  if (urls.includes(url)) return urls.filter((u) => u !== url);
  if (urls.length >= MAX_PHOTOS) return urls;
  return [...urls, url];
}

export function photosForContentType(urls: string[], contentType: ContentType): string[] {
  return contentType === "carousel" ? urls : urls.slice(0, 1);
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
