import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { ArrowLeft, ArrowRight, Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { Input, Label, Select, Textarea } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import {
  COST_PER_PHOTO,
  formatRp,
  type GenerationSet,
  LINEUP_MAX_COLORS,
  LINEUP_STYLE_OPTIONS,
  type LineupColorDraft,
  lineupDraftFromSet,
  lineupProblem,
  moveItem,
  readyLineupColors,
  useLineupGeneration,
} from "../hooks";

export function LineupPanel({ set, onClose }: { set: GenerationSet; onClose: () => void }) {
  const [colors, setColors] = useState<LineupColorDraft[]>(() => lineupDraftFromSet(set));
  const [newWarna, setNewWarna] = useState("");
  const [style, setStyle] = useState("hanger");
  const [styleNote, setStyleNote] = useState("");
  const { state, start, starting } = useLineupGeneration(set.id);
  const problem = lineupProblem(colors);
  const running = state.status === "processing";

  function addColor() {
    const warna = newWarna.trim().toUpperCase();
    if (!warna || colors.length >= LINEUP_MAX_COLORS) return;
    if (colors.some((c) => c.warna.toUpperCase() === warna)) {
      toast.error(`Warna ${warna} sudah ada.`);
      return;
    }
    setColors((all) => [...all, { warna, image: null }]);
    setNewWarna("");
  }

  async function handleGenerate() {
    const ok = await confirmDialog({
      title: `Buat lineup ${colors.length} warna?`,
      description: `Perkiraan biaya ${formatRp(COST_PER_PHOTO)}, dipotong dari saldo fal.ai. Lineup lama di set ini akan diganti.`,
      confirmLabel: "Ya, buat lineup",
    });
    if (!ok) return;
    try {
      await start({ colors: readyLineupColors(colors), style, styleNote });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lineup warna gagal dimulai. Coba lagi.");
    }
  }

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-[var(--radius-md)] bg-aurum-surface p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-aurum-text">Lineup Warna: semua warna dalam satu foto</p>
        <button
          type="button"
          aria-label="Tutup lineup warna"
          onClick={onClose}
          className="text-aurum-text-muted hover:text-aurum-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
        <div className="contents lg:flex lg:flex-col lg:gap-3">
          <p className="text-xs text-aurum-text-muted">Urutan = kiri ke kanan.</p>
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
                    setColors((all) => all.map((x, j) => (j === i ? { ...x, image: url } : x)))
                  }
                />
                <div className="flex justify-between">
                  <button
                    type="button"
                    aria-label={`Geser ${c.warna} ke kiri`}
                    disabled={i === 0}
                    onClick={() => setColors((all) => moveItem(all, i, -1))}
                    className="text-aurum-text-muted hover:text-aurum-text disabled:opacity-30"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${c.warna}`}
                    onClick={() => setColors((all) => all.filter((_, j) => j !== i))}
                    className="text-aurum-text-muted hover:text-aurum-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Geser ${c.warna} ke kanan`}
                    disabled={i === colors.length - 1}
                    onClick={() => setColors((all) => moveItem(all, i, 1))}
                    className="text-aurum-text-muted hover:text-aurum-text disabled:opacity-30"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-3">
          {colors.length < LINEUP_MAX_COLORS && (
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Label htmlFor="lineup-new-warna">Tambah warna</Label>
                <Input
                  id="lineup-new-warna"
                  maxLength={40}
                  value={newWarna}
                  onChange={(e) => setNewWarna(e.target.value)}
                  placeholder="mis. MAROON"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!newWarna.trim()}
                onClick={addColor}
              >
                <Plus className="h-4 w-4" />
                Tambah
              </Button>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <div className="min-w-40 flex-1">
              <Label htmlFor="lineup-style">Gaya</Label>
              <Select id="lineup-style" value={style} onChange={(e) => setStyle(e.target.value)}>
                {LINEUP_STYLE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="min-w-40 flex-[2]">
              <Label htmlFor="lineup-note">Catatan gaya (opsional, bahasa Inggris)</Label>
              <Textarea
                id="lineup-note"
                rows={2}
                maxLength={300}
                value={styleNote}
                onChange={(e) => setStyleNote(e.target.value)}
                placeholder="mis. soft morning light, dried flowers on the side"
              />
            </div>
          </div>
          {problem && <p className="text-xs text-aurum-text-muted">{problem}</p>}
          {running && (
            <p className="flex items-center gap-2 text-xs text-aurum-text-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Membuat lineup (±1-2 menit). Jangan tutup halaman ini.
            </p>
          )}
          {state.status === "failed" && (
            <p className="text-xs text-aurum-danger">Lineup gagal dibuat. {state.error}</p>
          )}
          {state.status === "completed" && (
            <img
              src={state.imageUrl}
              alt="Hasil lineup warna"
              className="w-56 max-w-full rounded-[var(--radius-sm)]"
            />
          )}
          <Button
            type="button"
            className="self-start"
            loading={starting}
            disabled={!!problem || running}
            onClick={handleGenerate}
          >
            {state.status === "completed" ? "Buat Ulang Lineup" : "Buat Lineup Warna"}
          </Button>
        </div>
      </div>
    </div>
  );
}
