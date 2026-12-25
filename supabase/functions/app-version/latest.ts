const APPS = ["admin", "catalog", "finance", "pos", "studio"] as const;

export type VersionApp = (typeof APPS)[number];

export function parseApp(input: unknown): VersionApp {
  const app = (input as { app?: unknown } | null)?.app;
  if (typeof app === "string" && (APPS as readonly string[]).includes(app)) {
    return app as VersionApp;
  }
  throw new Error("App tidak dikenal");
}

export function toLatest(
  rows: { version: string | null; built_at: string | null }[] | null,
): { version: string; built_at: string } | null {
  const row = rows?.[0];
  if (!row?.version || !row.built_at) return null;
  return { version: row.version, built_at: row.built_at };
}
