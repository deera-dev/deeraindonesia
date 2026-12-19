import { toast } from "@deera/shared/features/toast/hooks";
import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/ui/Button";
import { Input, Label } from "../../../shared/components/ui/Field";
import {
  buildPosterRequest,
  emptyPosterLines,
  type PosterLineDraft,
  useCreatePoster,
} from "../hooks";

export function PosterPanel({
  photoUrl,
  productKode,
  colors,
  onUse,
  onClose,
}: {
  photoUrl: string;
  productKode: string;
  colors: string[];
  onUse: (url: string) => void;
  onClose: () => void;
}) {
  const [lines, setLines] = useState<PosterLineDraft[]>(emptyPosterLines);
  const [subtitle, setSubtitle] = useState("");
  const [bottomCaption, setBottomCaption] = useState("");
  const [showCode, setShowCode] = useState(true);
  const [showColors, setShowColors] = useState(colors.length > 0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const { createPoster, creating } = useCreatePoster();
  const hasHeadline = lines.some((l) => l.text.trim());

  function updateLine(index: number, patch: Partial<PosterLineDraft>) {
    setLines((all) => all.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  async function handleRender() {
    try {
      const result = await createPoster(
        buildPosterRequest({
          photoUrl,
          lines,
          subtitle,
          productCode: showCode ? productKode : null,
          colors: showColors ? colors : [],
          bottomCaption,
        }),
      );
      setPreviewUrl(result.url);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Poster gagal dibuat. Coba lagi.");
    }
  }

  return (
    <div className="rounded-lg border border-border p-3">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-text">Poster dari foto pertama yang dipilih</p>
        <button
          type="button"
          aria-label="Tutup poster"
          onClick={onClose}
          className="text-text-faint hover:text-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {lines.map((line, i) => (
          <div key={`line-${i + 1}`} className="flex items-end gap-2">
            <div className="flex-1">
              <Label htmlFor={`poster-line-${i}`}>Judul baris {i + 1}</Label>
              <Input
                id={`poster-line-${i}`}
                maxLength={40}
                value={line.text}
                onChange={(e) => updateLine(i, { text: e.target.value })}
              />
            </div>
            <label className="mb-2 flex items-center gap-1 text-xs text-text-muted">
              <input
                type="checkbox"
                checked={line.script}
                onChange={(e) => updateLine(i, { script: e.target.checked })}
              />
              Tulisan tangan
            </label>
          </div>
        ))}
        <Label htmlFor="poster-subtitle">Subjudul (opsional)</Label>
        <Input
          id="poster-subtitle"
          maxLength={60}
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
        />
        <Label htmlFor="poster-bottom">Teks bawah (opsional)</Label>
        <Input
          id="poster-bottom"
          maxLength={200}
          value={bottomCaption}
          onChange={(e) => setBottomCaption(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm text-text">
          <input
            type="checkbox"
            checked={showCode}
            onChange={(e) => setShowCode(e.target.checked)}
          />
          Tampilkan kode produk
        </label>
        {colors.length > 0 && (
          <label className="flex items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={showColors}
              onChange={(e) => setShowColors(e.target.checked)}
            />
            Tampilkan pilihan warna ({colors.length})
          </label>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" loading={creating} disabled={!hasHeadline} onClick={handleRender}>
          {previewUrl ? "Buat Ulang Poster" : "Buat Poster"}
        </Button>
        {previewUrl && (
          <Button
            type="button"
            variant="outline"
            disabled={creating}
            onClick={() => onUse(previewUrl)}
          >
            Pakai sebagai Foto
          </Button>
        )}
      </div>
      {!hasHeadline && (
        <p className="mt-2 text-xs text-text-faint">Tulis minimal 1 baris judul dulu.</p>
      )}
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Pratinjau poster"
          className="mt-3 w-48 rounded border border-border"
        />
      )}
    </div>
  );
}
