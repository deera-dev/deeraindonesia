import { cldUrl } from "@deera/shared/lib/cloudinary";

/** The post's photo, large enough to judge before saving or posting. */
export function PostPhoto({ url, alt }: { url: string | undefined; alt: string }) {
  return (
    <div className="flex h-[46dvh] items-center justify-center overflow-hidden rounded-[18px] bg-aurum-surface-raised sm:h-[56dvh]">
      {url ? (
        <img src={cldUrl(url, { width: 900 })} alt={alt} className="h-full w-full object-contain" />
      ) : (
        <span className="text-base text-aurum-text-muted">Belum ada foto dipilih</span>
      )}
    </div>
  );
}
