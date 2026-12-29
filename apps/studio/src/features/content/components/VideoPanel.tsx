import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Clapperboard, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { FieldHint, Label, Select, Textarea } from "../../../shared/components/ui/Field";
import {
  clipProgress,
  estimateVideoCost,
  formatRupiah,
  useVideoGeneration,
  VIDEO_DURATION_OPTIONS,
} from "../hooks";

export function VideoPanel({
  photos,
  onVideo,
}: {
  photos: string[];
  onVideo: (url: string | null) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [seconds, setSeconds] = useState(5);
  const { state, start, starting, reset } = useVideoGeneration();
  const cost = estimateVideoCost(photos.length, seconds);
  const videoUrl = state.status === "completed" ? state.videoUrl : null;

  useEffect(() => {
    onVideo(videoUrl);
  }, [videoUrl, onVideo]);

  async function handleStart() {
    const ok = await confirmDialog({
      title: `Buat video dari ${photos.length} foto?`,
      description: `Tiap foto jadi klip ${seconds} detik lalu digabung. Perkiraan biaya ${formatRupiah(cost)}, dipotong dari saldo fal.ai.`,
      confirmLabel: "Ya, buat video",
    });
    if (!ok) return;
    try {
      await start({
        sourceImageUrls: photos,
        prompt: prompt.trim(),
        durationPerClipSeconds: seconds,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Video gagal dimulai. Coba lagi.");
    }
  }

  if (state.status === "processing") {
    const { done, total } = clipProgress(state.clipJobs);
    return (
      <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-aurum-bg p-4 text-sm text-aurum-text-muted">
        <Loader2 className="h-4 w-4 animate-spin text-aurum-accent-hover" />
        {state.mergeRequestId
          ? "Menggabungkan klip jadi 1 video..."
          : `Membuat klip video ${done} dari ${total}. Biasanya beberapa menit.`}
      </div>
    );
  }

  if (videoUrl) {
    return (
      <div className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-aurum-bg p-4">
        <video src={videoUrl} controls muted className="w-48 rounded" />
        <Button type="button" size="sm" variant="ghost" className="self-start" onClick={reset}>
          Buat Ulang Video
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-aurum-bg p-4">
      <Label htmlFor="video-prompt">Gerakan video</Label>
      <Textarea
        id="video-prompt"
        rows={3}
        maxLength={1000}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Contoh: model berjalan pelan ke arah kamera, kain gamis bergerak lembut"
      />
      <div className="max-w-48">
        <Label htmlFor="video-seconds">Durasi tiap klip</Label>
        <Select
          id="video-seconds"
          value={seconds}
          onChange={(e) => setSeconds(Number(e.target.value))}
        >
          {VIDEO_DURATION_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n} detik
            </option>
          ))}
        </Select>
      </div>
      <FieldHint>
        {photos.length} foto jadi {photos.length} klip, urutan sesuai pilihan foto. Perkiraan biaya{" "}
        {formatRupiah(cost)}.
      </FieldHint>
      {state.status === "failed" && <p className="text-sm text-aurum-danger">{state.error}</p>}
      <Button
        type="button"
        variant="outline"
        className="self-start"
        loading={starting}
        disabled={photos.length === 0 || !prompt.trim()}
        onClick={handleStart}
      >
        {!starting && <Clapperboard className="h-4 w-4" />}
        Buat Video
      </Button>
    </div>
  );
}
