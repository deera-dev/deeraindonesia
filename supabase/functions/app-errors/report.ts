export const APPS = ["admin", "catalog", "finance", "pos", "studio"] as const;
export const SOURCES = ["error", "unhandledrejection", "react"] as const;

export type AppName = (typeof APPS)[number];
export type ErrorSource = (typeof SOURCES)[number];

export interface ErrorReport {
  app: AppName;
  source: ErrorSource;
  message: string;
  stack: string | null;
  path: string | null;
}

const MESSAGE_MAX = 500;
const STACK_MAX = 4000;
const PATH_MAX = 200;

export function scrubText(text: string): string {
  return text
    .replace(/(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/g, "$1")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]+){0,2}/g, "[token]")
    .replace(/\+?\d[\d -]{7,}\d/g, "[angka]");
}

export function cleanPath(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/")) return null;
  const path = raw.split(/[?#]/)[0];
  const segments = path.split("/").map((s) => (/\d/.test(s) ? ":id" : s));
  return segments.join("/").slice(0, PATH_MAX);
}

export function browserName(userAgent: string | null): string {
  const ua = userAgent ?? "";
  const family = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Lainnya";
  return /Mobi|Android|iPhone|iPad/.test(ua) ? `${family} (HP)` : family;
}

export function firstFrame(stack: string | null): string {
  if (!stack) return "";
  const frame = stack.split("\n").find((line) => /\sat\s|@/.test(line)) ?? "";
  return frame
    .trim()
    .replace(/[?#][^\s)]*/g, "")
    .replace(/-[A-Za-z0-9_]{6,}\.js/g, ".js")
    .replace(/:\d+(:\d+)?/g, "");
}

export function parseReport(raw: unknown): ErrorReport {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const app = APPS.find((a) => a === input.app);
  if (!app) throw new Error("Nama aplikasi tidak dikenal.");
  const source = SOURCES.find((s) => s === input.source) ?? "error";
  const message = typeof input.message === "string" ? input.message.trim() : "";
  if (!message) throw new Error("Pesan error kosong.");
  const stack = typeof input.stack === "string" && input.stack.trim() ? input.stack : null;
  return {
    app,
    source,
    message: scrubText(message).slice(0, MESSAGE_MAX),
    stack: stack ? scrubText(stack).slice(0, STACK_MAX) : null,
    path: cleanPath(input.path),
  };
}

export async function fingerprintOf(report: ErrorReport): Promise<string> {
  const key = [report.app, report.message.replace(/\d+/g, "0"), firstFrame(report.stack)].join("|");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return Array.from(new Uint8Array(digest))
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
