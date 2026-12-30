import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import {
  type Generation,
  type GenerationSet,
  generationLabel,
  type PreviousPhoto,
  restoreConfirmText,
  useRestorePhoto,
} from "../hooks";

/** The picture from before the last redo, beside the one on show, with a button to swap them. */
export function PreviousPhotoPanel({
  set,
  gen,
  previous,
  onClose,
}: {
  set: GenerationSet;
  gen: Generation;
  previous: PreviousPhoto;
  onClose: () => void;
}) {
  const { restore, restoring } = useRestorePhoto();
  const label = generationLabel(gen);

  async function handleRestore() {
    const ok = await confirmDialog({
      title: `Balikin foto ${label} yang sebelumnya?`,
      description: restoreConfirmText(set, gen),
      confirmLabel: "Ya, balikin",
    });
    if (!ok) return;
    try {
      await restore(gen.id);
      toast.success(
        set.published_at
          ? "Foto dibalikin. Tekan Pasang Ulang kalau katalog mau ikut ganti."
          : "Foto dibalikin.",
      );
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Foto gagal dibalikin. Coba lagi.");
    }
  }

  return (
    <section aria-label={`Versi sebelumnya ${label}`} className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-aurum-text">Versi sebelumnya</p>
      <img
        src={cldUrl(previous.imageUrl, { width: 1200 })}
        alt={`Versi sebelumnya ${label}`}
        className="h-[34dvh] w-full rounded-[18px] bg-aurum-surface-raised object-contain sm:h-[50dvh]"
      />
      <div className="flex gap-2">
        <Button type="button" variant="outline" disabled={restoring} onClick={onClose}>
          Tutup
        </Button>
        <Button
          type="button"
          variant="highlight"
          className="flex-1"
          loading={restoring}
          onClick={handleRestore}
        >
          Balikin foto sebelumnya
        </Button>
      </div>
    </section>
  );
}
