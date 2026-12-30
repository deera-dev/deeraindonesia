import { PhotoTile } from "@deera/shared/components/aurum";
import { type Generation, generationLabel } from "../hooks";

const STATUS_TEXT: Record<string, string> = {
  queued: "Antre",
  processing: "Diproses",
  failed: "Gagal",
};

export function GenerationTile({
  gen,
  selected,
  onOpen,
}: {
  gen: Generation;
  selected?: boolean;
  onOpen: () => void;
}) {
  const status = STATUS_TEXT[gen.status];
  const hasVideo = gen.video_status === "completed" && !!gen.video_url;
  return (
    <PhotoTile
      photo={gen.output_thumb_url ?? gen.output_image_url}
      title={generationLabel(gen)}
      label={status}
      meta={gen.status === "failed" ? "Tap buat lihat alasannya" : hasVideo ? "Ada video" : null}
      width={400}
      selected={selected}
      onOpen={onOpen}
    />
  );
}
