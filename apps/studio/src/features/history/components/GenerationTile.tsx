import { Download, RefreshCw } from "lucide-react";
import { cn } from "../../../shared/lib/utils";
import { type Generation, generationLabel } from "../hooks";

const STATUS_TEXT: Record<string, string> = {
  queued: "Antre",
  processing: "Diproses",
  completed: "Selesai",
  failed: "Gagal",
};

export function GenerationTile({
  gen,
  onRegenerate,
  onDownload,
}: {
  gen: Generation;
  onRegenerate?: () => void;
  onDownload?: () => void;
}) {
  const label = generationLabel(gen);
  const failed = gen.status === "failed";
  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] bg-aurum-surface">
      {gen.output_image_url ? (
        <a
          href={gen.output_image_url}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full"
          title="Buka ukuran penuh"
        >
          <img
            src={gen.output_thumb_url ?? gen.output_image_url}
            loading="lazy"
            decoding="async"
            alt={label}
            className="aspect-[3/4] w-full bg-aurum-bg object-cover"
          />
        </a>
      ) : (
        <div
          className={cn(
            "flex aspect-[3/4] w-full flex-col items-center justify-center gap-1.5 overflow-y-auto bg-aurum-bg p-3 text-center text-xs",
            failed ? "text-aurum-danger" : "text-aurum-text-muted",
          )}
        >
          {failed ? (
            <>
              <span className="font-medium">Gagal</span>
              <span className="break-words text-[11px] leading-snug text-aurum-text-muted">
                {gen.error_message || "Tidak ada detail error dari server."}
              </span>
            </>
          ) : (
            "Belum ada gambar"
          )}
        </div>
      )}
      <div className="p-2.5">
        <div className="text-sm font-bold text-aurum-text">{label}</div>
        <div className="text-xs text-aurum-text-muted">
          {STATUS_TEXT[gen.status] ?? gen.status}
          {gen.video_status === "completed" && gen.video_url && (
            <a
              href={gen.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 text-aurum-accent hover:underline"
            >
              · video
            </a>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {onDownload && gen.output_image_url && (
            <button
              type="button"
              onClick={onDownload}
              aria-label={`Unduh ${label}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-aurum-bg px-3 text-xs font-semibold text-aurum-text hover:bg-aurum-border"
            >
              <Download className="h-3 w-3" aria-hidden="true" />
              Unduh
            </button>
          )}
          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-aurum-bg px-3 text-xs font-semibold text-aurum-text hover:bg-aurum-border"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Generate Ulang
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
