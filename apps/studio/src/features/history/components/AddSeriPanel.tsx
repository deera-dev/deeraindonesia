import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { Input } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { PinCheckbox } from "../../../shared/components/ui/PinCheckbox";
import {
  COST_PER_PHOTO,
  canAddSeriDraft,
  formatRp,
  type GenerationSet,
  MAX_ADD_SERI,
  readySeriEntries,
  type SeriDraft,
  setUsesPin,
  useAddSeri,
} from "../hooks";

export function AddSeriPanel({ set, onClose }: { set: GenerationSet; onClose: () => void }) {
  const [drafts, setDrafts] = useState<SeriDraft[]>([]);
  const [warna, setWarna] = useState("");
  const [usePin, setUsePin] = useState(() => setUsesPin(set));
  const { addSeri, adding } = useAddSeri();
  const navigate = useNavigate();
  const ready = readySeriEntries(drafts);

  function addDraft() {
    if (!canAddSeriDraft(drafts, warna)) return;
    setDrafts((d) => [...d, { warna: warna.trim(), image: null }]);
    setWarna("");
  }

  async function handleSubmit() {
    const photos = ready.length * 2;
    const ok = await confirmDialog({
      title: `Tambah ${ready.length} warna seri (${photos} foto)?`,
      description: `Perkiraan biaya ${formatRp(photos * COST_PER_PHOTO)}, dipotong dari saldo fal.ai.`,
      confirmLabel: "Ya, buat foto",
    });
    if (!ok) return;
    try {
      await addSeri({ setId: set.id, seriEntries: ready, usePin });
      toast.success("Warna seri sedang dibuat. Progresnya bisa dilihat di sini.");
      navigate({ to: "/generate", search: { set: set.id } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Warna seri gagal ditambahkan. Coba lagi.");
    }
  }

  return (
    <div className="mb-4 rounded-[var(--radius-md)] bg-aurum-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-aurum-text">
          Tambah warna seri ke set ini (maks {MAX_ADD_SERI} warna)
        </p>
        <button
          type="button"
          aria-label="Tutup"
          onClick={onClose}
          className="text-aurum-text-muted hover:text-aurum-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mb-3 flex max-w-sm gap-2">
        <Input
          aria-label="Nama warna seri baru"
          placeholder="Contoh: MAROON"
          value={warna}
          onChange={(e) => setWarna(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addDraft();
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          onClick={addDraft}
          disabled={!canAddSeriDraft(drafts, warna)}
        >
          <Plus className="h-4 w-4" />
          Tambah
        </Button>
      </div>
      <div className="mb-3 flex flex-wrap gap-3">
        {drafts.map((d) => (
          <div key={d.warna} className="relative w-32">
            <ImageUploadField
              label={d.warna}
              folder="generate-input"
              aspect="aspect-[3/4]"
              required
              value={d.image}
              onChange={(url) =>
                setDrafts((all) => all.map((x) => (x.warna === d.warna ? { ...x, image: url } : x)))
              }
            />
            <button
              type="button"
              aria-label={`Hapus warna ${d.warna}`}
              onClick={() => setDrafts((all) => all.filter((x) => x.warna !== d.warna))}
              className="absolute right-0 top-0 rounded p-0.5 text-aurum-text-muted hover:text-aurum-danger"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <PinCheckbox className="mb-3" checked={usePin} onChange={setUsePin} />
      <Button type="button" loading={adding} disabled={ready.length === 0} onClick={handleSubmit}>
        Buat Foto Seri
      </Button>
      {drafts.length > 0 && ready.length === 0 && (
        <p className="mt-2 text-xs text-aurum-text-muted">
          Upload foto flat-lay untuk tiap warna dulu.
        </p>
      )}
    </div>
  );
}
