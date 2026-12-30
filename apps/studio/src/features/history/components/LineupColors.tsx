import { Button } from "@deera/shared/components/aurum";
import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Input, Label } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { type LineupColorDraft, moveItem } from "../hooks";

const MOVE = "text-aurum-text-muted hover:text-aurum-text disabled:opacity-30";

export function LineupColors({
  colors,
  onChange,
}: {
  colors: LineupColorDraft[];
  /** Takes a change, not a list: a photo can finish uploading after other changes. */
  onChange: (change: (colors: LineupColorDraft[]) => LineupColorDraft[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-3">
      {colors.map((c, i) => (
        <div key={c.warna} className="flex w-32 flex-col gap-1">
          <ImageUploadField
            label={c.warna}
            folder="generate-input"
            aspect="aspect-[3/4]"
            required
            value={c.image}
            onChange={(url) =>
              onChange((all) => all.map((x) => (x.warna === c.warna ? { ...x, image: url } : x)))
            }
          />
          <div className="flex justify-between">
            <button
              type="button"
              aria-label={`Geser ${c.warna} ke kiri`}
              disabled={i === 0}
              onClick={() => onChange((all) => moveItem(all, i, -1))}
              className={MOVE}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={`Hapus ${c.warna}`}
              onClick={() => onChange((all) => all.filter((x) => x.warna !== c.warna))}
              className="text-aurum-text-muted hover:text-aurum-danger"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={`Geser ${c.warna} ke kanan`}
              disabled={i === colors.length - 1}
              onClick={() => onChange((all) => moveItem(all, i, 1))}
              className={MOVE}
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AddLineupColor({
  suggestions,
  onAdd,
}: {
  /** Colours of the product that are not in the lineup yet. */
  suggestions: string[];
  onAdd: (warna: string) => void;
}) {
  const [warna, setWarna] = useState("");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Label htmlFor="lineup-new-warna">Tambah warna</Label>
          <Input
            id="lineup-new-warna"
            maxLength={40}
            value={warna}
            onChange={(e) => setWarna(e.target.value)}
            placeholder="mis. MAROON"
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!warna.trim()}
          onClick={() => {
            onAdd(warna);
            setWarna("");
          }}
        >
          <Plus className="h-4 w-4" />
          Tambah
        </Button>
      </div>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((name) => (
            <Button
              key={name}
              type="button"
              size="sm"
              variant="outline"
              aria-label={`Tambah ${name}`}
              onClick={() => onAdd(name)}
            >
              <Plus className="h-4 w-4" />
              {name}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
