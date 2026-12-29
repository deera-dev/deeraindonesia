import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Loader2, Plus, X } from "lucide-react";
import { useState } from "react";
import { cn } from "../../lib/utils";

interface PhotoSlotProps {
  /** Short word shown in the empty box, e.g. "Depan". */
  label: string;
  /** Full name for screen readers, e.g. "Depan NAVY". */
  name?: string;
  value: string | null;
  uploading?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
  onClear: () => void;
  className?: string;
}

export function PhotoSlot({
  label,
  name = label,
  value,
  uploading = false,
  disabled = false,
  onFiles,
  onClear,
  className,
}: PhotoSlotProps) {
  const [over, setOver] = useState(false);
  const blocked = disabled || uploading;

  return (
    <div
      className={cn("relative h-24 w-[72px] shrink-0", disabled && "opacity-40", className)}
      onDragOver={(e) => {
        e.preventDefault();
        if (!blocked) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setOver(false);
        const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
        if (!blocked && files.length > 0) onFiles(files);
      }}
    >
      <label
        className={cn(
          "flex h-full w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-[15px] bg-aurum-surface-raised text-center text-sm font-bold text-aurum-text-muted focus-within:ring-2 focus-within:ring-aurum-accent",
          !value && "border-2 border-dashed border-aurum-border-strong",
          over && "border-aurum-accent text-aurum-text",
          blocked ? "cursor-default" : "cursor-pointer hover:text-aurum-text",
        )}
      >
        {uploading ? (
          <Loader2 className="h-5 w-5 animate-spin" aria-label="Mengunggah" />
        ) : value ? (
          <img
            src={cldUrl(value, { width: 200 })}
            alt={name}
            className="h-full w-full object-cover"
          />
        ) : (
          <>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {label}
          </>
        )}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={value ? `Ganti foto ${name}` : `Foto ${name}`}
          disabled={blocked}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (files.length > 0) onFiles(files);
          }}
        />
      </label>
      {value && !uploading && (
        <button
          type="button"
          onClick={onClear}
          aria-label={`Hapus foto ${name}`}
          className="absolute -right-2 -top-2 flex h-11 w-11 items-start justify-end p-2.5"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white">
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}
