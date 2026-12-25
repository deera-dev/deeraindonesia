import { supabase } from "./supabase";

/* global __DEERA_BUILD__ */
export const currentBuild =
  typeof __DEERA_BUILD__ !== "undefined" && __DEERA_BUILD__
    ? __DEERA_BUILD__
    : { version: "dev", builtAt: "", env: "unknown" };

export async function fetchProductionVersion(app) {
  const { data, error } = await supabase.functions.invoke("app-version", {
    body: { action: "latest", input: { app } },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  const row = data?.data;
  return row?.version && row?.built_at ? { version: row.version, builtAt: row.built_at } : null;
}

export function isUpdateAvailable(build, production) {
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

export function formatVersion(version, builtAt) {
  if (!builtAt) return `${version} (lokal)`;
  const time = new Date(builtAt);
  if (Number.isNaN(time.getTime())) return version;
  return `${dateFmt.format(time)} · ${version}`;
}

const RELOADED_KEY = "deera-chunk-reload";

export function installStaleChunkReload() {
  window.addEventListener("vite:preloadError", (event) => {
    const marker = `${currentBuild.version}|${currentBuild.builtAt}`;
    if (sessionStorage.getItem(RELOADED_KEY) === marker) return;
    sessionStorage.setItem(RELOADED_KEY, marker);
    event.preventDefault();
    window.location.reload();
  });
}
