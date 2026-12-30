import { Badge, Button } from "@deera/shared/components/aurum";
import { ImageOff, Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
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
    <Card>
      <div className="flex aspect-[3/4] items-center justify-center bg-aurum-bg">
        {gen.status === "completed" && image ? (
          <a href={gen.output_image_url ?? image} target="_blank" rel="noreferrer">
            <img src={image} alt={roleLabel(gen)} className="h-full w-full object-cover" />
          </a>
        ) : gen.status === "failed" ? (
          <ImageOff className="h-6 w-6 text-aurum-danger" />
        ) : (
          <Loader2 className="h-6 w-6 animate-spin text-aurum-accent-hover" />
        )}
      </div>
      <div className="p-2">
        <p className="text-xs font-semibold text-aurum-text">{roleLabel(gen)}</p>
        {gen.status === "completed" && <Badge status="success">Selesai</Badge>}
        {gen.status === "failed" && <Badge status="danger">Gagal</Badge>}
        {gen.status === "processing" && <Badge status="info">Sedang dibuat</Badge>}
        {gen.status === "queued" && <Badge status="neutral">Menunggu giliran</Badge>}
        {gen.status === "failed" && gen.error_message && (
          <p className="mt-1 text-[11px] text-aurum-danger">{gen.error_message}</p>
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

  if (loading) return <p className="text-sm text-aurum-text-muted">Memuat status generate...</p>;
  if (!progress) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-aurum-danger">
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
      <div className="aurum-tile aurum-tile--lime flex flex-col gap-2">
        <span className="text-sm font-bold">
          {finished ? finishMessage(progress.status) : "Sedang membuat foto"}
        </span>
        <span className="font-display text-4xl leading-none">
          {done}/{total}
        </span>
        <div
          className="h-3 overflow-hidden rounded-full bg-black/10"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-label="Foto selesai"
        >
          <div
            className="h-full rounded-full bg-aurum-on-tile transition-[width]"
            style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }}
          />
        </div>
        {!finished && (
          <span className="text-xs font-semibold">
            Boleh ditinggal. Fotonya tetap dibuat dan masuk ke Hasil Foto.
          </span>
        )}
        {finished && progress.totalCost > 0 && (
          <span className="text-xs font-semibold">
            Biaya tercatat {formatRp(progress.totalCost)}.
          </span>
        )}
      </div>
      {error && !finished && (
        <p className="text-xs text-aurum-danger">
          Status terakhir gagal dibaca, sistem mencoba lagi otomatis.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
        {progress.generations.map((gen) => (
          <GenerationTile key={gen.id} gen={gen} />
        ))}
      </div>
    </div>
  );
}
