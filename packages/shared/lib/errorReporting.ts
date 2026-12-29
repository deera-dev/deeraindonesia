import { supabase } from "./supabase";

export type ReportingApp = "admin" | "catalog" | "finance" | "pos" | "studio";
type ErrorSource = "error" | "unhandledrejection" | "react";

const MAX_REPORTS_PER_PAGE = 10;
const IGNORED = [/ResizeObserver loop/i, /^Script error\.?$/i];

const sent = new Set<string>();
let currentApp: ReportingApp | null = null;

function describeError(error: unknown): { message: string; stack: string | null } {
  if (error instanceof Error) {
    return { message: error.message || error.name, stack: error.stack ?? null };
  }
  if (typeof error === "string") return { message: error, stack: null };
  return { message: "Error tanpa pesan", stack: null };
}

export function reportError(error: unknown, source: ErrorSource = "error"): void {
  if (!currentApp || sent.size >= MAX_REPORTS_PER_PAGE) return;
  const { message, stack } = describeError(error);
  if (IGNORED.some((pattern) => pattern.test(message))) return;
  const key = `${source}|${message}|${stack?.split("\n")[1] ?? ""}`;
  if (sent.has(key)) return;
  sent.add(key);
  const input = { app: currentApp, source, message, stack, path: window.location.pathname };
  try {
    supabase.functions.invoke("app-errors", { body: { action: "report", input } }).catch(() => {});
  } catch {}
}

export function installErrorReporting(app: ReportingApp): void {
  if (currentApp) return;
  currentApp = app;
  window.addEventListener("error", (event) => reportError(event.error ?? event.message, "error"));
  window.addEventListener("unhandledrejection", (event) =>
    reportError(event.reason, "unhandledrejection"),
  );
}

export const reactRootErrorOptions = {
  onUncaughtError: (error: unknown) => reportError(error, "react"),
  onCaughtError: (error: unknown) => reportError(error, "react"),
};
