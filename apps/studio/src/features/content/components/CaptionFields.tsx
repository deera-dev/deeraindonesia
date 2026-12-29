import { Button } from "@deera/shared/components/aurum";
import { Sparkles } from "lucide-react";
import type { Ref } from "react";
import { FieldHint, Label, Textarea } from "../../../shared/components/ui/Field";

export function CaptionFields({
  caption,
  hashtags,
  notes,
  generating,
  disabled,
  captionRef,
  onCaption,
  onHashtags,
  onNotes,
  onRemake,
}: {
  caption: string;
  hashtags: string;
  notes: string;
  generating: boolean;
  disabled: boolean;
  captionRef: Ref<HTMLTextAreaElement>;
  onCaption: (text: string) => void;
  onHashtags: (text: string) => void;
  onNotes: (text: string) => void;
  onRemake: () => void;
}) {
  const written = !!caption.trim();
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Label htmlFor="new-post-notes">Catatan untuk AI, boleh kosong</Label>
        <Textarea
          id="new-post-notes"
          rows={2}
          value={notes}
          onChange={(e) => onNotes(e.target.value)}
          placeholder='mis. "promo 15% sampai 31 Desember"'
          className="bg-aurum-surface-raised"
        />
        <FieldHint className="text-sm">AI tidak mengarang diskon atau klaim lain.</FieldHint>
      </div>
      <div>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="new-post-caption">Caption</Label>
          {written && (
            <Button
              size="sm"
              variant="ghost"
              loading={generating}
              disabled={disabled}
              onClick={onRemake}
            >
              {!generating && <Sparkles className="h-4 w-4" aria-hidden="true" />}
              Buat Ulang Caption
            </Button>
          )}
        </div>
        <Textarea
          ref={captionRef}
          id="new-post-caption"
          rows={written ? 8 : 3}
          value={caption}
          onChange={(e) => onCaption(e.target.value)}
          placeholder="Tulis sendiri, atau tap Buat Caption di bawah"
          className="bg-aurum-surface-raised"
        />
      </div>
      {(written || hashtags) && (
        <div>
          <Label htmlFor="new-post-hashtags">Hashtag</Label>
          <Textarea
            id="new-post-hashtags"
            rows={2}
            value={hashtags}
            onChange={(e) => onHashtags(e.target.value)}
            className="bg-aurum-surface-raised"
          />
        </div>
      )}
    </div>
  );
}
