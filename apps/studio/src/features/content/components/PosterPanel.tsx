import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Input, Label } from "../../../shared/components/ui/Field";
import {
  buildPosterRequest,
  emptyPosterLines,
  headlineText,
  linesFromSuggestion,
  type PosterLineDraft,
  useCreatePoster,
  useSuggestBottomCaption,
  useSuggestHeadline,
} from "../hooks";

export function PosterPanel({
  photoUrl,
  productKode,
  colors,
  theme,
  notes,
  onUse,
  onClose,
}: {
  photoUrl: string;
  productKode: string;
  colors: string[];
  theme: string;
  notes: string;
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
  const { suggest, suggesting } = useSuggestHeadline();
  const { suggestBottom, suggestingBottom } = useSuggestBottomCaption();
  const busy = creating || suggesting || suggestingBottom;
  const hasHeadline = lines.some((l) => l.text.trim());

  function updateLine(index: number, patch: Partial<PosterLineDraft>) {
    setLines((all) => all.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  async function handleSuggest() {
    try {
      const result = await suggest({ productKode, theme, extraNotes: notes });
      setLines(linesFromSuggestion(result.headline));
      setSubtitle(result.subtitle ?? "");
      setBottomCaption(result.bottomCaption ?? "");
      toast.success("Saran judul sudah diisi. Ubah kalau perlu, lalu buat poster.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Saran judul gagal dibuat. Coba lagi.");
    }
  }

  async function handleSuggestBottom() {
    try {
      const result = await suggestBottom({
        productKode,
        theme,
        extraNotes: notes,
        headlineText: headlineText(lines),
      });
      setBottomCaption(result.bottomCaption);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Teks bawah gagal dibuat. Coba lagi.");
    }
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
    <div className="rounded-[var(--radius-md)] bg-aurum-bg p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-aurum-text">Poster dari foto pertama yang dipilih</p>
        <button
          type="button"
          aria-label="Tutup poster"
          onClick={onClose}
          className="text-aurum-text-muted hover:text-aurum-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="mb-3"
        loading={suggesting}
        disabled={busy && !suggesting}
        onClick={handleSuggest}
      >
        {!suggesting && <Sparkles className="h-3.5 w-3.5" />}
        Saran Judul dari AI
      </Button>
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
            <label className="mb-2 flex items-center gap-1 text-xs text-aurum-text-muted">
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
        <div className="flex items-end justify-between gap-2">
          <Label htmlFor="poster-bottom">Teks bawah (opsional)</Label>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            loading={suggestingBottom}
            disabled={busy && !suggestingBottom}
            onClick={handleSuggestBottom}
          >
            {!suggestingBottom && <Sparkles className="h-3.5 w-3.5" />}
            Ganti dari AI
          </Button>
        </div>
        <Input
          id="poster-bottom"
          maxLength={200}
          value={bottomCaption}
          onChange={(e) => setBottomCaption(e.target.value)}
        />
        <label className="flex items-center gap-2 text-sm text-aurum-text">
          <input
            type="checkbox"
            checked={showCode}
            onChange={(e) => setShowCode(e.target.checked)}
          />
          Tampilkan kode produk
        </label>
        {colors.length > 0 && (
          <label className="flex items-center gap-2 text-sm text-aurum-text">
            <input
              type="checkbox"
              checked={showColors}
              onChange={(e) => setShowColors(e.target.checked)}
            />
            Tampilkan pilihan warna ({colors.length})
          </label>
        )}
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          type="button"
          className="flex-1"
          loading={creating}
          disabled={!hasHeadline || (busy && !creating)}
          onClick={handleRender}
        >
          {previewUrl ? "Buat Ulang" : "Buat Poster"}
        </Button>
        {previewUrl && (
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            disabled={creating}
            onClick={() => onUse(previewUrl)}
          >
            Pakai Foto
          </Button>
        )}
      </div>
      {!hasHeadline && (
        <p className="mt-2 text-xs text-aurum-text-muted">Tulis minimal 1 baris judul dulu.</p>
      )}
      {previewUrl && (
        <img
          src={previewUrl}
          alt="Pratinjau poster"
          className="mt-3 w-48 max-w-full rounded-[var(--radius-sm)]"
        />
      )}
    </div>
  );
}
