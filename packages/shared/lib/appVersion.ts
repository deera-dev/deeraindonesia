import { z } from "zod";
import { invokeEdgeFunction } from "./edgeFunction";

export type VersionApp = "admin" | "catalog" | "finance" | "pos" | "studio";

export interface BuildInfo {
  version: string;
  builtAt: string;
  env: string;
}

export interface ProductionVersion {
  version: string;
  builtAt: string;
}

declare const __DEERA_BUILD__: BuildInfo | undefined;

export const currentBuild: BuildInfo =
  typeof __DEERA_BUILD__ !== "undefined" && __DEERA_BUILD__
    ? __DEERA_BUILD__
    : { version: "dev", builtAt: "", env: "unknown" };

const productionSchema = z
  .object({ version: z.string(), built_at: z.string() })
  .nullable()
  .transform((row): ProductionVersion | null =>
    row ? { version: row.version, builtAt: row.built_at } : null,
  );

export function fetchProductionVersion(app: VersionApp): Promise<ProductionVersion | null> {
  return invokeEdgeFunction("app-version", "latest", { app }, productionSchema);
}

export function isUpdateAvailable(
  build: BuildInfo,
  production: ProductionVersion | null | undefined,
): boolean {
  if (!production || build.env !== "production" || !build.builtAt) return false;
  if (production.version === build.version) return false;
  return new Date(production.builtAt).getTime() > new Date(build.builtAt).getTime();
}

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function formatVersion(version: string, builtAt: string): string {
  if (!builtAt) return `${version} (lokal)`;
  const time = new Date(builtAt);
  if (Number.isNaN(time.getTime())) return version;
  return `${dateFmt.format(time)} · ${version}`;
}

const RELOADED_KEY = "deera-chunk-reload";

export function installStaleChunkReload(): void {
  window.addEventListener("vite:preloadError", (event) => {
    const marker = `${currentBuild.version}|${currentBuild.builtAt}`;
    if (sessionStorage.getItem(RELOADED_KEY) === marker) return;
    sessionStorage.setItem(RELOADED_KEY, marker);
    event.preventDefault();
    window.location.reload();
  });
}
