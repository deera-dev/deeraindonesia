import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyMediaErrorMessage, uploadMedia } from "@deera/shared/lib/mediaUpload";
import { ImageIcon, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "../../lib/utils";
import { Label } from "./Field";

interface ImageUploadFieldProps {
  label: string;
  folder: string;
  value: string | null;
  onChange: (url: string | null) => void;
  aspect?: string;
  required?: boolean;
}

export function ImageUploadField({
  label,
  folder,
  value,
  onChange,
  aspect = "aspect-square",
  required,
}: ImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadMedia(file, { kind: "image" });
      onChange(result.url);
    } catch (err) {
      toast.error(friendlyMediaErrorMessage(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <Label>
        {label}
        {required && " *"}
      </Label>
      <div
        className={cn(
          "relative flex w-full items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border-2 border-dashed border-aurum-border-strong bg-aurum-bg",
          aspect,
        )}
      >
        {value ? (
          <>
            <img src={value} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label={`Hapus foto ${label}`}
              className="absolute right-0 top-0 flex h-11 w-11 items-start justify-end p-1.5"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white">
                <X className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </>
        ) : uploading ? (
          <Loader2 className="h-6 w-6 animate-spin text-aurum-text-muted" />
        ) : (
          <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 text-aurum-text-muted">
            <ImageIcon className="h-6 w-6" />
            <span className="text-sm font-semibold">Upload</span>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              data-folder={folder}
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>
        )}
      </div>
    </div>
  );
}
