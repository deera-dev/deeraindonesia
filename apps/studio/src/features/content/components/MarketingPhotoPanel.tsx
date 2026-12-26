import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles, X } from "lucide-react";
import { useState } from "react";
import { useStartMarketingPhoto } from "../../freeform";
import { type SceneDraft, scenesFromStoryboard, useSuggestStoryboard } from "../hooks";
import { SceneSlot } from "./SceneSlot";

export function MarketingPhotoPanel({
  photos,
  productKode,
  theme,
  notes,
  onUse,
  onClose,
}: {
  photos: string[];
  productKode: string;
  theme: string;
  notes: string;
  onUse: (sourceUrl: string, newUrl: string) => void;
  onClose: () => void;
}) {
  const [sources] = useState(photos);
  const [drafts, setDrafts] = useState<Record<string, SceneDraft>>({});
  const [used, setUsed] = useState<Record<string, string>>({});
  const { suggestStoryboard, suggestingStoryboard } = useSuggestStoryboard();
  const { startMarketing } = useStartMarketingPhoto();

  async function handleStoryboard() {
    try {
      const result = await suggestStoryboard({
        productKode,
        theme,
        extraNotes: notes,
        sceneCount: sources.length,
      });
      setDrafts((prev) => scenesFromStoryboard(sources, result.scenes, prev));
      toast.success("Arahan suasana sudah diisi. Periksa dulu, lalu buat satu per satu.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Alur cerita gagal dibuat. Coba lagi.");
    }
  }

  function handleUse(sourceUrl: string, newUrl: string) {
    onUse(used[sourceUrl] ?? sourceUrl, newUrl);
    setUsed((prev) => ({ ...prev, [sourceUrl]: newUrl }));
  }

  return (
    <div className="rounded-lg border border-aurum-border p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm text-aurum-text">Foto marketing dari foto yang dipilih</p>
        <button
          type="button"
          aria-label="Tutup foto marketing"
          onClick={onClose}
          className="text-aurum-text-muted hover:text-aurum-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="mb-3 text-xs text-aurum-text-muted">
        AI mengganti suasana foto jadi momen yang lebih hidup. Wajah model dan bajunya tetap sama.
      </p>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="mb-3"
        loading={suggestingStoryboard}
        onClick={handleStoryboard}
      >
        {!suggestingStoryboard && <Sparkles className="h-3.5 w-3.5" />}
        {sources.length > 1 ? "Buat Alur Cerita dari AI" : "Saran Suasana dari AI"}
      </Button>
      <div className="flex flex-col gap-2">
        {sources.map((url, i) => (
          <SceneSlot
            key={url}
            id={`marketing-scene-${i}`}
            label={`Arahan suasana foto ${i + 1}`}
            previewUrl={url}
            draft={drafts[url]}
            confirmTitle="Buat foto marketing?"
            onChange={(scene) => setDrafts((prev) => ({ ...prev, [url]: { ...prev[url], scene } }))}
            onStart={(scene) => startMarketing({ sourceImageUrl: url, sceneDescription: scene })}
            onUse={(newUrl) => handleUse(url, newUrl)}
          />
        ))}
      </div>
    </div>
  );
}
