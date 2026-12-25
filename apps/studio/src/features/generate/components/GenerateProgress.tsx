import { ImageOff, Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Badge } from "../../../shared/components/ui/Badge";
import { Button } from "../../../shared/components/ui/Button";
import { Card } from "../../../shared/components/ui/Card";
import {
  finishMessage,
  formatRp,
  isFinished,
  type PolledGeneration,
  progressCount,
  roleLabel,
  useGenerateProgress,
} from "../hooks";

function GenerationTile({ gen }: { gen: PolledGeneration }) {
  const image = gen.output_thumb_url ?? gen.output_image_url;
  return (
    <Card className="w-44">
      <div className="flex aspect-[3/4] items-center justify-center bg-white/[0.03]">
        {gen.status === "completed" && image ? (
          <a href={gen.output_image_url ?? image} target="_blank" rel="noreferrer">
            <img src={image} alt={roleLabel(gen)} className="h-full w-full object-cover" />
          </a>
        ) : gen.status === "failed" ? (
          <ImageOff className="h-6 w-6 text-danger" />
        ) : (
          <Loader2 className="h-6 w-6 animate-spin text-gold-soft" />
        )}
      </div>
      <div className="p-2">
        <p className="truncate text-xs text-text">{roleLabel(gen)}</p>
        {gen.status === "completed" && <Badge tone="success">Selesai</Badge>}
        {gen.status === "failed" && <Badge tone="danger">Gagal</Badge>}
        {gen.status === "processing" && <Badge tone="gold">Sedang dibuat</Badge>}
        {gen.status === "queued" && <Badge>Menunggu giliran</Badge>}
        {gen.status === "failed" && gen.error_message && (
          <p className="mt-1 text-[11px] text-danger">{gen.error_message}</p>
        )}
      </div>
    </Card>
  );
}

export function GenerateProgress({
  setId,
  onNew,
  onFinished,
}: {
  setId: string;
  onNew: () => void;
  onFinished: () => void;
}) {
  const { progress, loading, error } = useGenerateProgress(setId);
  const finished = progress ? isFinished(progress.status) : false;

  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    if (finished) onFinishedRef.current();
  }, [finished]);

  if (loading) return <p className="text-sm text-text-faint">Memuat status generate...</p>;
  if (!progress) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-danger">
          {error instanceof Error ? error.message : "Status generate tidak bisa dibaca."}
        </p>
        <Button type="button" variant="outline" onClick={onNew}>
          Kembali ke form
        </Button>
      </div>
    );
  }

  const { done, total } = progressCount(progress.generations);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-text">
            {finished
              ? finishMessage(progress.status)
              : `Sedang membuat foto: ${done} dari ${total} selesai.`}
          </p>
          {!finished && (
            <p className="mt-1 text-xs text-text-muted">
              Biarkan halaman ini terbuka sampai semua foto selesai.
            </p>
          )}
          {finished && progress.totalCost > 0 && (
            <p className="mt-1 text-xs text-text-muted">
              Biaya tercatat {formatRp(progress.totalCost)}.
            </p>
          )}
        </div>
      </div>
      {error && !finished && (
        <p className="text-xs text-danger">
          Status terakhir gagal dibaca, sistem mencoba lagi otomatis.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {progress.generations.map((gen) => (
          <GenerationTile key={gen.id} gen={gen} />
        ))}
      </div>
    </div>
  );
}
