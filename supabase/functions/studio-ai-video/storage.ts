import { type CloudinaryConfig, sha1Hex, signatureBase } from "../studio-ai-image/storage.ts";

export const VIDEO_FOLDER = "deera/studio/videos";

export function videoPublicId(request: {
  mergeRequestId: string | null;
  clipJobs: { requestId: string }[];
}): string {
  const raw = request.mergeRequestId ?? request.clipJobs[0]?.requestId ?? "video";
  return raw.replace(/[^a-zA-Z0-9_-]/g, "");
}

export async function storeVideo(
  sourceUrl: string,
  publicId: string,
  config: CloudinaryConfig | null,
  fetchFn: typeof fetch = fetch,
  now: () => number = Date.now,
): Promise<string> {
  if (!config) return sourceUrl;
  try {
    const params = {
      folder: VIDEO_FOLDER,
      overwrite: "true",
      public_id: publicId,
      timestamp: Math.floor(now() / 1000).toString(),
    };
    const form = new FormData();
    form.set("file", sourceUrl);
    form.set("api_key", config.apiKey);
    form.set("signature", await sha1Hex(signatureBase(params, config.apiSecret)));
    for (const [key, value] of Object.entries(params)) form.set(key, value);
    const res = await fetchFn(`https://api.cloudinary.com/v1_1/${config.cloudName}/video/upload`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) return sourceUrl;
    const json = (await res.json()) as { secure_url?: string };
    return json.secure_url ?? sourceUrl;
  } catch {
    return sourceUrl;
  }
}
