import { cldUrl } from "@deera/shared/lib/cloudinary";

export type ShareOutcome = "shared" | "cancelled" | "failed";

export function canSharePhotos(): boolean {
  return typeof navigator.share === "function" && typeof navigator.canShare === "function";
}

async function photoFile(url: string, name: string): Promise<File> {
  const res = await fetch(cldUrl(url, { width: 1440 }));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const blob = await res.blob();
  const ext = blob.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
  return new File([blob], `${name}.${ext}`, { type: blob.type });
}

/** Opens the phone's share sheet with the photos. */
export async function sharePhotos(urls: string[], text: string, name: string) {
  try {
    const files = await Promise.all(urls.map((url, i) => photoFile(url, `${name}-${i + 1}`)));
    if (!navigator.canShare({ files })) return "failed" satisfies ShareOutcome;
    await navigator.share({ files, text });
    return "shared" satisfies ShareOutcome;
  } catch (err) {
    const cancelled = err instanceof Error && err.name === "AbortError";
    return (cancelled ? "cancelled" : "failed") satisfies ShareOutcome;
  }
}
