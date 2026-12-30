import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Loader2, X } from "lucide-react";
import { useRef, useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { Label, Select, Textarea } from "../../../shared/components/ui/Field";
import {
  COST_PER_PHOTO,
  formatRp,
  type GenerationSet,
  isSameWarna,
  LINEUP_MAX_COLORS,
  LINEUP_STYLE_OPTIONS,
  type LineupColorDraft,
  lineupProblem,
  readyLineupColors,
  useLineupColors,
  useLineupGeneration,
} from "../hooks";
import { AddLineupColor, LineupColors } from "./LineupColors";

export function LineupPanel({ set, onClose }: { set: GenerationSet; onClose: () => void }) {
  const { saved, productColors, photoOf, loading } = useLineupColors(set);
  const [edited, setEdited] = useState<LineupColorDraft[] | null>(null);
  const colors = edited ?? saved;
  const latest = useRef(colors);
  latest.current = colors;
  const [style, setStyle] = useState("vertical");
  const [styleNote, setStyleNote] = useState("");
  const { state, start, starting } = useLineupGeneration(set.id);
  const problem = lineupProblem(colors);
  const running = state.status === "processing";
  const unused = productColors.filter((w) => !colors.some((c) => isSameWarna(c.warna, w)));
  const colorHint = loading
    ? "Lagi nyari foto warna yang udah ada."
    : colors.some((c) => c.image) &&
      "Foto warna yang udah ada langsung dimasukin. Cek dulu, bisa diganti atau dihapus.";

  function addColor(name: string) {
    const warna = name.trim().toUpperCase();
    if (!warna || colors.length >= LINEUP_MAX_COLORS) return;
    if (colors.some((c) => isSameWarna(c.warna, warna))) {
      toast.error(`Warna ${warna} sudah ada.`);
      return;
    }
    change((all) => [...all, { warna, image: photoOf(warna) }]);
  }

  function change(update: (all: LineupColorDraft[]) => LineupColorDraft[]) {
    latest.current = update(latest.current);
    setEdited(latest.current);
  }

  async function handleGenerate() {
    const ok = await confirmDialog({
      title: `Buat Seri Warna dari ${colors.length} warna?`,
      description: `Perkiraan biaya ${formatRp(COST_PER_PHOTO)}, dipotong dari saldo fal.ai. Seri Warna lama di set ini akan diganti.`,
      confirmLabel: "Ya, buat",
    });
    if (!ok) return;
    try {
      await start({ colors: readyLineupColors(colors), style, styleNote });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Seri Warna gagal dimulai. Coba lagi.");
    }
  }

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-[var(--radius-md)] bg-aurum-surface p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-aurum-text">Seri Warna: semua warna dalam satu foto</p>
        <button
          type="button"
          aria-label="Tutup Seri Warna"
          onClick={onClose}
          className="text-aurum-text-muted hover:text-aurum-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
        <div className="contents lg:flex lg:flex-col lg:gap-3">
          <p className="text-xs text-aurum-text-muted">
            Urutan di foto: {style === "vertical" ? "atas ke bawah" : "kiri ke kanan"}.
          </p>
          {colorHint && <p className="text-xs text-aurum-text-muted">{colorHint}</p>}
          <LineupColors colors={colors} onChange={change} />
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-3">
          {colors.length < LINEUP_MAX_COLORS && (
            <AddLineupColor suggestions={unused} onAdd={addColor} />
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
              Membuat Seri Warna (±1-2 menit). Jangan tutup halaman ini.
            </p>
          )}
          {state.status === "failed" && (
            <p className="text-xs text-aurum-danger">Seri Warna gagal dibuat. {state.error}</p>
          )}
          {state.status === "completed" && (
            <img
              src={state.imageUrl}
              alt="Hasil Seri Warna"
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
            {state.status === "completed" ? "Buat Ulang Seri Warna" : "Buat Seri Warna"}
          </Button>
        </div>
      </div>
    </div>
  );
}
