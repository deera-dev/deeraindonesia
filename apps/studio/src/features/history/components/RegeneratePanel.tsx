import { Button, Fold } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { FieldHint, Label, Textarea } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { PinCheckbox } from "../../../shared/components/ui/PinCheckbox";
import {
  BACKGROUND_SUMMARY,
  COST_PER_PHOTO,
  formatRp,
  type Generation,
  generationLabel,
  MAX_CORRECTION_NOTE,
  MAX_CORRECTION_REFERENCES,
  type RegenerateBackground,
  regenerateConfirmText,
  useRegenerate,
} from "../hooks";
import { RegenerateBackgroundPicker } from "./RegenerateBackgroundPicker";

const SLOTS = Array.from({ length: MAX_CORRECTION_REFERENCES }, (_, i) => i);

export function RegeneratePanel({
  gen,
  setId,
  initialUsePin = false,
  onClose,
}: {
  gen: Generation;
  setId: string;
  initialUsePin?: boolean;
  onClose: () => void;
}) {
  const [usePin, setUsePin] = useState(initialUsePin);
  const [note, setNote] = useState("");
  const [refs, setRefs] = useState<(string | null)[]>(SLOTS.map(() => null));
  const [lock, setLock] = useState(false);
  const [background, setBackground] = useState<RegenerateBackground>({ mode: "keep" });
  const canLock = !!gen.output_image_url && !!note.trim();
  const { regenerate, regenerating } = useRegenerate();
  const navigate = useNavigate();
  const label = generationLabel(gen);
  const referenceImageUrls = refs.filter((r): r is string => !!r);
  const needsNote = referenceImageUrls.length > 0 && !note.trim();

  async function handleSubmit() {
    const ok = await confirmDialog({
      title: `Generate Ulang ${label}?`,
      description: regenerateConfirmText(gen, note, canLock && lock, background.mode),
      confirmLabel: "Ya, generate ulang",
    });
    if (!ok) return;
    try {
      await regenerate({
        generationId: gen.id,
        note: note.trim() || undefined,
        referenceImageUrls,
        lockGarment: canLock && lock,
        background: canLock && lock ? undefined : background,
        usePin,
      });
      toast.success("Foto sedang dibuat ulang. Progresnya bisa dilihat di sini.");
      navigate({ to: "/generate", search: { set: setId } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Foto gagal digenerate ulang. Coba lagi.");
    }
  }

  const extras = [
    usePin ? "Pakai pin" : null,
    canLock && lock ? null : BACKGROUND_SUMMARY[background.mode],
    referenceImageUrls.length > 0 ? `${referenceImageUrls.length} referensi` : null,
  ].filter(Boolean);

  return (
    <section aria-label={`Generate Ulang ${label}`} className="flex flex-col gap-3">
      <div>
        <Label htmlFor="regenerate-note">Apa yang mau dibenerin? Boleh kosong</Label>
        <Textarea
          id="regenerate-note"
          rows={3}
          maxLength={MAX_CORRECTION_NOTE}
          placeholder="Contoh: lengannya terlalu pendek, buat sampai pergelangan tangan."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="bg-aurum-surface-raised"
        />
        <FieldHint>
          Kalau kosong, AI bikin versi baru dari foto ini. {note.length}/{MAX_CORRECTION_NOTE}
        </FieldHint>
      </div>
      {gen.output_image_url && (
        <label className="flex min-h-11 items-start gap-3 text-base text-aurum-text">
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 shrink-0"
            checked={lock}
            disabled={!note.trim()}
            onChange={(e) => setLock(e.target.checked)}
          />
          <span>
            Ubah yang ditulis aja
            <span className="block text-sm text-aurum-text-muted">
              Bagian lain di foto ini dibiarin sama.
            </span>
          </span>
        </label>
      )}
      <Fold
        title="Opsi lain"
        summary={extras.length > 0 ? extras.join(", ") : "Pin, foto referensi"}
      >
        <PinCheckbox checked={usePin} onChange={setUsePin} />
        {!(canLock && lock) && (
          <RegenerateBackgroundPicker value={background} onChange={setBackground} />
        )}
        <p className="mt-3 mb-1 text-sm font-semibold text-aurum-text">
          Foto referensi, maksimal {SLOTS.length}
        </p>
        <div className="grid grid-cols-3 gap-3">
          {SLOTS.map((i) => (
            <ImageUploadField
              key={i}
              label={`Referensi ${i + 1}`}
              folder="generate-input"
              aspect="aspect-[3/4]"
              value={refs[i] ?? null}
              onChange={(url) => setRefs((all) => all.map((r, j) => (j === i ? url : r)))}
            />
          ))}
        </div>
      </Fold>
      {needsNote && (
        <p className="text-sm text-aurum-danger">
          Tulis catatan perbaikan supaya foto referensinya bisa dipakai.
        </p>
      )}
      <div className="flex gap-2">
        <Button type="button" variant="outline" disabled={regenerating} onClick={onClose}>
          Batal
        </Button>
        <Button
          type="button"
          variant="highlight"
          className="flex-1"
          loading={regenerating}
          disabled={needsNote}
          onClick={handleSubmit}
        >
          Generate Ulang, {formatRp(COST_PER_PHOTO)}
        </Button>
      </div>
    </section>
  );
}
