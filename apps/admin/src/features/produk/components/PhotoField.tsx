import { fieldLabelClass } from "@deera/shared/components/aurum";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import type { ImageState } from "./ImageSection";

const frame = "relative block w-full aspect-[3/4] rounded-[18px]";

const isBusy = (img: ImageState) => img.type === "file" && img.status === "compressing";

export function UploadTile({
  label,
  multiple,
  onFiles,
}: {
  label: string;
  multiple?: boolean;
  onFiles: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label
      className={`${frame} !flex flex-col items-center justify-center gap-1 border-2 border-dashed border-aurum-border-strong font-body text-sm font-bold text-aurum-text cursor-pointer hover:border-aurum-accent`}
    >
      <Plus size={22} aria-hidden />
      {label}
      <input
        type="file"
        accept="image/*"
        multiple={multiple}
        onChange={onFiles}
        className="hidden"
      />
    </label>
  );
}

export function PhotoPreview({
  image,
  alt,
  removeLabel,
  width,
  saving,
  onRemove,
  children,
}: {
  image: ImageState;
  alt: string;
  removeLabel: string;
  width: number;
  saving: boolean;
  onRemove: () => void;
  children?: ReactNode;
}) {
  return (
    <div className={frame}>
      <img
        src={image.type === "file" ? image.preview : cldUrl(image.url, { width })}
        alt={alt}
        className="w-full h-full object-cover rounded-[18px]"
      />
      {isBusy(image) && (
        <div className="absolute inset-0 flex items-center justify-center rounded-[18px] bg-black/50 font-body text-sm font-bold text-white">
          Mengecilkan...
        </div>
      )}
      <button
        type="button"
        aria-label={removeLabel}
        onClick={onRemove}
        disabled={saving || isBusy(image)}
        className="absolute top-0 right-0 w-11 h-11 flex items-center justify-center disabled:opacity-40"
      >
        <span className="w-7 h-7 rounded-full bg-aurum-danger text-white flex items-center justify-center">
          <X size={16} aria-hidden />
        </span>
      </button>
      {children}
    </div>
  );
}

export function MoveButtons({
  name,
  first,
  last,
  saving,
  onMove,
}: {
  name: string;
  first: boolean;
  last: boolean;
  saving: boolean;
  onMove: (dir: number) => void;
}) {
  const btn =
    "w-11 h-11 rounded-full bg-aurum-surface/90 text-aurum-text flex items-center justify-center disabled:opacity-30";
  return (
    <div className="absolute inset-x-1 bottom-1 flex justify-between">
      <button
        type="button"
        aria-label={`Geser ${name} ke kiri`}
        onClick={() => onMove(-1)}
        disabled={first || saving}
        className={btn}
      >
        <ChevronLeft size={18} aria-hidden />
      </button>
      <button
        type="button"
        aria-label={`Geser ${name} ke kanan`}
        onClick={() => onMove(1)}
        disabled={last || saving}
        className={btn}
      >
        <ChevronRight size={18} aria-hidden />
      </button>
    </div>
  );
}

function SizeInfo({ image }: { image: ImageState | null }) {
  if (image?.type !== "file" || !image.originalSizeMB) return null;
  const small = "compressed" in image && image.compressed ? image.compressedSizeMB : null;
  return (
    <p className="mt-1 font-body text-sm text-aurum-text-muted">
      {image.originalSizeMB.toFixed(2)} MB
      {small != null && ` → ${small.toFixed(2)} MB`}
    </p>
  );
}

/** One photo with its label, upload tile, and messages. */
export default function PhotoField({
  label,
  removeLabel,
  image,
  notice,
  error,
  saving,
  onFiles,
  onRemove,
}: {
  label: string;
  removeLabel: string;
  image: ImageState | null;
  notice: string;
  error: string;
  saving: boolean;
  onFiles: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="min-w-0">
      <span className={fieldLabelClass}>{label}</span>
      {image ? (
        <PhotoPreview
          image={image}
          alt="Preview"
          removeLabel={removeLabel}
          width={400}
          saving={saving}
          onRemove={onRemove}
        />
      ) : (
        <UploadTile label="Upload" onFiles={onFiles} />
      )}
      <SizeInfo image={image} />
      {notice && (
        <p className="mt-1 font-body text-sm font-semibold text-aurum-warning">{notice}</p>
      )}
      {error && (
        <p role="alert" className="mt-1 font-body text-sm font-semibold text-aurum-danger">
          {error}
        </p>
      )}
    </div>
  );
}
