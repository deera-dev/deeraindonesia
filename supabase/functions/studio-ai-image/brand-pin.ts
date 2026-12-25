import { type CloudinaryConfig, sha1Hex, signatureBase } from "./storage.ts";

export const BRAND_PIN_PUBLIC_ID = "deera/studio/brand/pin";
const PIN_TRANSFORM = "c_limit,w_1600,q_auto:good";
const CACHE_MS = 5 * 60 * 1000;
const MISS_CACHE_MS = 60 * 1000;

let cached: { url: string | null; expiresAt: number } | null = null;

export function resetBrandPinCache(): void {
  cached = null;
}

export function brandPinUrl(cloudName: string, version: number): string {
  return `https://res.cloudinary.com/${cloudName}/image/upload/${PIN_TRANSFORM}/v${version}/${BRAND_PIN_PUBLIC_ID}.jpg`;
}

function basicAuth(config: CloudinaryConfig): string {
  return `Basic ${btoa(`${config.apiKey}:${config.apiSecret}`)}`;
}

export async function getBrandPinUrl(
  config: CloudinaryConfig | null,
  fetchFn: typeof fetch = fetch,
  now: () => number = Date.now,
): Promise<string | null> {
  if (cached && cached.expiresAt > now()) return cached.url;
  let url: string | null = null;
  if (config) {
    try {
      const res = await fetchFn(
        `https://api.cloudinary.com/v1_1/${config.cloudName}/resources/image/upload/${BRAND_PIN_PUBLIC_ID}`,
        { headers: { Authorization: basicAuth(config) } },
      );
      const json = res.ok ? ((await res.json()) as { version?: number }) : null;
      if (json?.version) url = brandPinUrl(config.cloudName, json.version);
    } catch {
      url = null;
    }
  }
  cached = { url, expiresAt: now() + (url ? CACHE_MS : MISS_CACHE_MS) };
  return url;
}

export function isCloudinaryImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.includes("/image/upload/")
    );
  } catch {
    return false;
  }
}

export function parseSetBrandPinRequest(raw: unknown): { imageUrl: string } {
  const body = (raw ?? {}) as Record<string, unknown>;
  const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
  if (!isCloudinaryImageUrl(imageUrl)) throw new Error("Upload foto pin dulu.");
  return { imageUrl };
}

export async function uploadBrandPin(
  sourceUrl: string,
  config: CloudinaryConfig | null,
  fetchFn: typeof fetch = fetch,
  now: () => number = Date.now,
): Promise<string> {
  if (!config) throw new Error("Penyimpanan foto belum diatur. Hubungi admin.");
  const params = {
    invalidate: "true",
    overwrite: "true",
    public_id: BRAND_PIN_PUBLIC_ID,
    timestamp: Math.floor(now() / 1000).toString(),
  };
  const form = new FormData();
  form.set("file", sourceUrl);
  form.set("api_key", config.apiKey);
  form.set("signature", await sha1Hex(signatureBase(params, config.apiSecret)));
  for (const [key, value] of Object.entries(params)) form.set(key, value);
  const res = await fetchFn(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });
  const json = res.ok ? ((await res.json()) as { version?: number }) : null;
  if (!json?.version) throw new Error("Upload foto pin gagal. Coba lagi.");
  const url = brandPinUrl(config.cloudName, json.version);
  cached = { url, expiresAt: now() + CACHE_MS };
  return url;
}
