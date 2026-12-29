import { Button } from "@deera/shared/components/aurum";
import { Sparkles } from "lucide-react";
import { Input, Label } from "../../../shared/components/ui/Field";
import type { PosterLineDraft } from "../hooks";

export function PosterFields({
  lines,
  subtitle,
  bottomCaption,
  showCode,
  showColors,
  colorCount,
  suggestingBottom,
  suggestBottomDisabled,
  onLine,
  onSubtitle,
  onBottomCaption,
  onShowCode,
  onShowColors,
  onSuggestBottom,
}: {
  lines: PosterLineDraft[];
  subtitle: string;
  bottomCaption: string;
  showCode: boolean;
  showColors: boolean;
  colorCount: number;
  suggestingBottom: boolean;
  suggestBottomDisabled: boolean;
  onLine: (index: number, patch: Partial<PosterLineDraft>) => void;
  onSubtitle: (text: string) => void;
  onBottomCaption: (text: string) => void;
  onShowCode: (show: boolean) => void;
  onShowColors: (show: boolean) => void;
  onSuggestBottom: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {lines.map((line, i) => (
        <div key={`line-${i + 1}`} className="flex items-end gap-2">
          <div className="flex-1">
            <Label htmlFor={`poster-line-${i}`}>Judul baris {i + 1}</Label>
            <Input
              id={`poster-line-${i}`}
              maxLength={40}
              value={line.text}
              onChange={(e) => onLine(i, { text: e.target.value })}
            />
          </div>
          <label className="flex min-h-11 items-center gap-2 text-sm text-aurum-text-muted">
            <input
              type="checkbox"
              checked={line.script}
              onChange={(e) => onLine(i, { script: e.target.checked })}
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
        onChange={(e) => onSubtitle(e.target.value)}
      />
      <div className="flex items-end justify-between gap-2">
        <Label htmlFor="poster-bottom">Teks bawah (opsional)</Label>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          loading={suggestingBottom}
          disabled={suggestBottomDisabled}
          onClick={onSuggestBottom}
        >
          {!suggestingBottom && <Sparkles className="h-3.5 w-3.5" />}
          Ganti dari AI
        </Button>
      </div>
      <Input
        id="poster-bottom"
        maxLength={200}
        value={bottomCaption}
        onChange={(e) => onBottomCaption(e.target.value)}
      />
      <label className="flex min-h-11 items-center gap-2 text-base text-aurum-text">
        <input type="checkbox" checked={showCode} onChange={(e) => onShowCode(e.target.checked)} />
        Tampilkan kode produk
      </label>
      {colorCount > 0 && (
        <label className="flex min-h-11 items-center gap-2 text-base text-aurum-text">
          <input
            type="checkbox"
            checked={showColors}
            onChange={(e) => onShowColors(e.target.checked)}
          />
          Tampilkan pilihan warna ({colorCount})
        </label>
      )}
    </div>
  );
}
