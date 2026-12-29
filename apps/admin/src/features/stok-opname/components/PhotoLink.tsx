import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useState } from "react";
import PhotoLightbox from "../../../shared/components/PhotoLightbox";

export default function PhotoLink({
  image,
  kode,
}: {
  image: string | null | undefined;
  kode: string;
}) {
  const [open, setOpen] = useState(false);
  if (!image) return <span className="text-sm text-aurum-text-muted">Belum ada foto</span>;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Lihat foto ${kode}`}
        className="min-h-11 font-body text-sm font-bold text-aurum-text underline underline-offset-4"
      >
        Lihat foto
      </button>
      <PhotoLightbox
        images={[cldUrl(image, { width: 1400 })]}
        index={open ? 0 : null}
        onClose={() => setOpen(false)}
        onNavigate={() => {}}
      />
    </>
  );
}
