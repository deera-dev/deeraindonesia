import { fieldLabelClass } from "@deera/shared/components/aurum";
import { MAX_VIDEO_MB, validateMedia } from "@deera/shared/lib/mediaUpload";
import { useState } from "react";

export type VideoFieldState =
  | { type: "url"; url: string }
  | { type: "file"; file: File; sizeMB: number };

export default function VideoSection({
  video,
  onChange,
  saving,
}: {
  video: VideoFieldState | null;
  onChange: (video: VideoFieldState | null) => void;
  saving: boolean;
}) {
  const [error, setError] = useState("");
  return (
    <div>
      <span className={fieldLabelClass}>Video (boleh kosong)</span>
      {video ? (
        <div className="space-y-1">
          {video.type === "url" ? (
            <video
              src={video.url}
              className="w-full max-h-48 rounded-2xl bg-black"
              controls
              muted
              playsInline
            />
          ) : (
            <div className="flex items-center gap-2 p-4 rounded-2xl bg-aurum-surface-raised font-body text-base text-aurum-text">
              <span className="truncate">{video.file.name}</span>
              {video.sizeMB != null && (
                <span className="shrink-0 text-sm text-aurum-text-muted">
                  ({video.sizeMB.toFixed(1)} MB)
                </span>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={saving}
            className="min-h-11 font-body text-sm font-bold text-aurum-danger underline underline-offset-4 disabled:opacity-40"
          >
            Hapus Video
          </button>
        </div>
      ) : (
        <label className="flex items-center justify-center min-h-14 rounded-2xl border-2 border-dashed border-aurum-border-strong font-body text-base font-bold text-aurum-text cursor-pointer hover:border-aurum-accent">
          Upload Video
          <input
            type="file"
            accept="video/*"
            className="hidden"
            disabled={saving}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const { ok, sizeMB } = validateMedia(file, "video");
              if (!ok) {
                setError(
                  `Ukuran video melebihi batas maksimum ${MAX_VIDEO_MB} MB untuk paket Cloudinary Free.`,
                );
                return;
              }
              setError("");
              onChange({ type: "file", file, sizeMB });
            }}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="mt-2 font-body text-sm font-semibold text-aurum-danger">
          {error}
        </p>
      )}
    </div>
  );
}
