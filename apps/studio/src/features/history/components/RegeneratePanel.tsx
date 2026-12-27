import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { FieldHint, Label, Textarea } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { PinCheckbox } from "../../../shared/components/ui/PinCheckbox";
import {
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
  const [background, setBackground] = useState<RegenerateBackground>({ mode: "auto" });
  const canLock = !!gen.output_image_url && !!note.trim();
  const { regenerate, regenerating } = useRegenerate();
  const navigate = useNavigate();
  const label = generationLabel(gen);
  const referenceImageUrls = refs.filter((r): r is string => !!r);
  const needsNote = referenceImageUrls.length > 0 && !note.trim();

  async function handleSubmit() {
    const ok = await confirmDialog({
      title: `Generate Ulang ${label}?`,
      description: regenerateConfirmText(gen, note, canLock && lock),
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

  return (
    <div className="mb-4 rounded-[var(--radius-md)] bg-aurum-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-aurum-text">Generate Ulang: {label}</p>
        <button
          type="button"
          aria-label="Tutup"
          onClick={onClose}
          className="text-aurum-text-muted hover:text-aurum-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <Label htmlFor="regenerate-note">Catatan perbaikan (boleh kosong)</Label>
      <Textarea
        id="regenerate-note"
        rows={3}
        maxLength={MAX_CORRECTION_NOTE}
        placeholder="Contoh: lengannya terlalu pendek, buat sampai pergelangan tangan."
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <FieldHint>
        Kalau kosong, AI membuat ulang dengan hasil acak yang baru. {note.length}/
        {MAX_CORRECTION_NOTE}
      </FieldHint>
      {gen.output_image_url && (
        <label className="mt-2 flex items-start gap-2 text-sm text-aurum-text">
          <input
            type="checkbox"
            className="mt-1"
            checked={lock}
            disabled={!note.trim()}
            onChange={(e) => setLock(e.target.checked)}
          />
          <span>
            Kunci produk
            <span className="block text-xs text-aurum-text-muted">
              AI hanya memperbaiki yang ditulis di catatan.
            </span>
          </span>
        </label>
      )}
      <PinCheckbox className="mt-2" checked={usePin} onChange={setUsePin} />
      {!(canLock && lock) && (
        <RegenerateBackgroundPicker value={background} onChange={setBackground} />
      )}
      <p className="mt-3 mb-1 text-sm text-aurum-text">
        Foto referensi (opsional, maks {SLOTS.length})
      </p>
      <div className="mb-3 flex flex-wrap gap-3">
        {SLOTS.map((i) => (
          <div key={i} className="w-24">
            <ImageUploadField
              label={`Referensi ${i + 1}`}
              folder="generate-input"
              aspect="aspect-[3/4]"
              value={refs[i] ?? null}
              onChange={(url) => setRefs((all) => all.map((r, j) => (j === i ? url : r)))}
            />
          </div>
        ))}
      </div>
      {needsNote && (
        <p className="mb-2 text-xs text-aurum-danger">
          Tulis catatan perbaikan supaya foto referensinya bisa dipakai.
        </p>
      )}
      <Button type="button" loading={regenerating} disabled={needsNote} onClick={handleSubmit}>
        Generate Ulang
      </Button>
    </div>
  );
}
