import { cldUrl } from "@deera/shared/lib/cloudinary";

/** Photo and text at the top of an action sheet, so nobody has to guess what they tapped. */
export function SheetPhoto({
  url,
  alt,
  text,
}: {
  url: string | null;
  alt: string;
  text?: string | null;
}) {
  if (!url && !text) return null;
  return (
    <div className="mb-3 flex items-start gap-3">
      {url && (
        <img
          src={cldUrl(url, { width: 400 })}
          alt={alt}
          loading="lazy"
          className="max-h-60 w-36 shrink-0 rounded-[18px] bg-aurum-surface-raised object-cover"
        />
      )}
      {text && <p className="min-w-0 text-base text-aurum-text">{text}</p>}
    </div>
  );
}
