export const THUMB_TRANSFORM = "c_limit,w_720,q_auto,f_jpg";

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export async function sha1Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function signatureBase(params: Record<string, string>, apiSecret: string): string {
  const joined = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return `${joined}${apiSecret}`;
}

export function generationFolder(setId: string): string {
  return `deera/studio/generations/${setId}`;
}

export function thumbUrlFor(secureUrl: string): string | null {
  const marker = "/image/upload/";
  const idx = secureUrl.indexOf(marker);
  if (idx === -1) return null;
  const at = idx + marker.length;
  return `${secureUrl.slice(0, at)}${THUMB_TRANSFORM}/${secureUrl.slice(at)}`;
}

export interface StoredImage {
  imageUrl: string;
  thumbUrl: string | null;
}

export async function storeGeneratedImage(
  sourceUrl: string,
  setId: string,
  generationId: string,
  config: CloudinaryConfig | null,
  fetchFn: typeof fetch = fetch,
  now: () => number = Date.now,
): Promise<StoredImage> {
  if (!config) return { imageUrl: sourceUrl, thumbUrl: null };
  try {
    const params = {
      folder: generationFolder(setId),
      overwrite: "true",
      public_id: generationId,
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
    if (!res.ok) {
      const reason = (await res.text()).slice(0, 200);
      console.error(`[studio-ai-image] Cloudinary refused a photo (${res.status}): ${reason}`);
      return { imageUrl: sourceUrl, thumbUrl: null };
    }
    const json = (await res.json()) as { secure_url?: string };
    if (!json.secure_url) return { imageUrl: sourceUrl, thumbUrl: null };
    return { imageUrl: json.secure_url, thumbUrl: thumbUrlFor(json.secure_url) };
  } catch {
    return { imageUrl: sourceUrl, thumbUrl: null };
  }
}
