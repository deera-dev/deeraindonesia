import { cldUrl } from "@deera/shared/lib/cloudinary";
import { friendlyMediaErrorMessage, uploadMedia } from "@deera/shared/lib/mediaUpload";
import type { ChangeEvent } from "react";
import { useRef, useState } from "react";

type UploadStatus = "ready" | "compressing" | "uploading" | "success" | "failed";

interface UploadSizes {
  originalSizeMB: number;
  compressedSizeMB: number;
}

const STATUS_LABEL: Record<UploadStatus, string> = {
  ready: "Pilih Foto",
  compressing: "Ngecilin foto...",
  uploading: "Ngunggah...",
  success: "Kesimpan",
  failed: "Pilih Foto",
};

export default function FotoUpload({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const [status, setStatus] = useState<UploadStatus | null>(null);
  const [progress, setProgress] = useState(0);
  const [sizes, setSizes] = useState<UploadSizes | null>(null);
  const [errMsg, setErrMsg] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErrMsg("");
    setSizes(null);
    setProgress(0);
    try {
      const result = await uploadMedia(file, {
        kind: "image",
        onProgress: setProgress,
        onStatus: (s: string, info?: object) => {
          const meta = (info ?? {}) as Partial<UploadSizes>;
          setStatus(s as UploadStatus);
          if (meta.originalSizeMB != null) {
            setSizes({
              originalSizeMB: meta.originalSizeMB,
              compressedSizeMB: meta.compressedSizeMB ?? meta.originalSizeMB,
            });
          }
        },
      });
      onChange(result.url);
    } catch (err) {
      console.error("Upload foto gagal:", err);
      setErrMsg(friendlyMediaErrorMessage(err));
    } finally {
      setProgress(0);
    }
  }

  const isBusy = status === "compressing" || status === "uploading";

  if (value) {
    return (
      <div className="flex items-center gap-3">
        <img
          src={cldUrl(value, { width: 80, height: 80, crop: "fill" })}
          alt="Foto bahan"
          className="w-16 h-16 object-cover rounded-2xl shrink-0"
        />
        <div className="space-y-1.5">
          <p className="font-body text-sm text-aurum-text-muted">Foto kesimpan</p>
          <button
            type="button"
            onClick={() => {
              onChange("");
              setStatus(null);
              setSizes(null);
              setErrMsg("");
            }}
            className="min-h-11 -my-2 font-body text-sm font-bold text-aurum-danger underline underline-offset-2"
          >
            Hapus foto
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <button
        type="button"
        disabled={isBusy}
        onClick={() => inputRef.current?.click()}
        className="flex items-center gap-2 min-h-11 px-4 rounded-full border border-dashed border-aurum-border-strong font-body text-sm font-bold text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent transition disabled:opacity-50"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="w-4 h-4 shrink-0"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        {status === "uploading"
          ? `Ngunggah ${progress}%`
          : status
            ? STATUS_LABEL[status]
            : "Pilih Foto"}
      </button>
      {sizes && (
        <p className="mt-1 font-body text-sm text-aurum-text-muted">
          {sizes.compressedSizeMB !== sizes.originalSizeMB ? (
            <>
              {sizes.originalSizeMB.toFixed(2)} MB →{" "}
              <span className="text-aurum-success">{sizes.compressedSizeMB.toFixed(2)} MB</span>
            </>
          ) : (
            `${sizes.originalSizeMB.toFixed(2)} MB`
          )}
        </p>
      )}
      {errMsg && <p className="mt-1 font-body text-sm text-aurum-danger max-w-xs">{errMsg}</p>}
    </div>
  );
}
