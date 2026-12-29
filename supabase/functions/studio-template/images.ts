const CLOUDINARY_HOST = "res.cloudinary.com";
const UPLOAD_MARKER = "/image/upload/";

export function sizedForTemplate(url: string, width: number): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (parsed.hostname !== CLOUDINARY_HOST) return url;
  const idx = url.indexOf(UPLOAD_MARKER);
  if (idx === -1) return url;
  const at = idx + UPLOAD_MARKER.length;
  return `${url.slice(0, at)}c_limit,w_${width},q_auto,f_jpg/${url.slice(at)}`;
}
