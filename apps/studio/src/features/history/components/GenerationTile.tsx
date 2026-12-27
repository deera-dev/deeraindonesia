import { Download, RefreshCw, Trash2 } from "lucide-react";
import { cn } from "../../../shared/lib/utils";
import { type Generation, generationLabel, roleLabel } from "../hooks";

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
  onDelete,
  deleting = false,
}: {
  gen: Generation;
  onRegenerate?: () => void;
  onDownload?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
}) {
  const label = generationLabel(gen);
  const failed = gen.status === "failed";
  return (
    <div className="relative overflow-hidden rounded-[var(--radius-md)] bg-aurum-surface">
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
      {onDownload && gen.output_image_url && (
        <button
          type="button"
          onClick={onDownload}
          aria-label={`Unduh ${label}`}
          title="Unduh"
          className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-aurum-surface/90 text-aurum-text shadow-[var(--shadow-md)]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      <div className="p-2.5">
        <div className="text-sm font-bold text-aurum-text">{roleLabel(gen.image_role)}</div>
        <div className="text-xs text-aurum-text-muted">
          {gen.variant_warna ? `${gen.variant_warna} · ` : ""}
          {STATUS_TEXT[gen.status] ?? gen.status}
          {gen.video_status === "completed" && gen.video_url && (
            <a
              href={gen.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 font-semibold text-aurum-text underline"
            >
              video
            </a>
          )}
        </div>
        {(onRegenerate || onDelete) && (
          <div className="mt-2 flex items-center gap-2">
            {onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-aurum-bg px-3 text-xs font-semibold text-aurum-text hover:bg-aurum-border"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Generate Ulang
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                disabled={deleting}
                aria-label={`Hapus ${label}`}
                title="Hapus foto"
                className="ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-aurum-bg text-aurum-danger hover:bg-aurum-border disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
