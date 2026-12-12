import type { ContentPost, ContentStatus, ContentType } from "./schema";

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
