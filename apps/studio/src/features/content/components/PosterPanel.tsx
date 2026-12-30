import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles } from "lucide-react";
import { useRef, useState } from "react";
import {
  buildPosterRequest,
  emptyPosterLines,
  headlineText,
  linesFromSuggestion,
  type PosterLineDraft,
  type ProductOption,
  useCreatePoster,
  usePosterColors,
  useSuggestBottomCaption,
  useSuggestHeadline,
} from "../hooks";
import { PosterFields } from "./PosterFields";
import { PostPhoto } from "./PostPhoto";

export function PosterPanel({
  photoUrl,
  product,
  theme,
  notes,
  onUse,
  onClose,
}: {
  photoUrl: string;
  product: ProductOption;
  theme: string;
  notes: string;
  onUse: (url: string) => void;
  onClose: () => void;
}) {
  const productKode = product.kode;
  const colors = usePosterColors(product);
  const [lines, setLines] = useState<PosterLineDraft[]>(emptyPosterLines);
  const [subtitle, setSubtitle] = useState("");
  const [bottomCaption, setBottomCaption] = useState("");
  const [showCode, setShowCode] = useState(true);
  const [showColors, setShowColors] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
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
      previewRef.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Poster gagal dibuat. Coba lagi.");
    }
  }

  return (
    <Modal
      open
      size="wide"
      compact
      closeOnBack
      title="Poster"
      subtitle="Dari foto pertama yang dipilih"
      onClose={onClose}
      footer={
        <>
          <Button
            type="button"
            variant={previewUrl ? "outline" : "highlight"}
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
              variant="highlight"
              className="flex-1"
              disabled={creating}
              onClick={() => onUse(previewUrl)}
            >
              Pakai Foto
            </Button>
          )}
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
        <div ref={previewRef} className="sm:sticky sm:top-0">
          <PostPhoto
            url={previewUrl ?? photoUrl}
            alt={previewUrl ? "Pratinjau poster" : "Foto yang dipakai"}
          />
          <p role="status" className="mt-1.5 text-sm font-semibold text-aurum-text-muted">
            {previewUrl
              ? "Ini posternya. Belum kepakai sampai kamu tap Pakai Foto."
              : hasHeadline
                ? "Posternya muncul di sini."
                : "Tulis minimal 1 baris judul dulu."}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            loading={suggesting}
            disabled={busy && !suggesting}
            onClick={handleSuggest}
          >
            {!suggesting && <Sparkles className="h-4 w-4" aria-hidden="true" />}
            Saran Judul dari AI
          </Button>
          <PosterFields
            lines={lines}
            subtitle={subtitle}
            bottomCaption={bottomCaption}
            showCode={showCode}
            showColors={showColors}
            colorCount={colors.length}
            suggestingBottom={suggestingBottom}
            suggestBottomDisabled={busy && !suggestingBottom}
            onLine={updateLine}
            onSubtitle={setSubtitle}
            onBottomCaption={setBottomCaption}
            onShowCode={setShowCode}
            onShowColors={setShowColors}
            onSuggestBottom={handleSuggestBottom}
          />
        </div>
      </div>
    </Modal>
  );
}
