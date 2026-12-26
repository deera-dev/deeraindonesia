import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Label, Select } from "../../../shared/components/ui/Field";
import { useStartComboPhoto } from "../../freeform";
import {
  GROUP_SCENE_OPTIONS,
  MAX_GROUP_EXTRAS,
  type ProductOption,
  type SceneDraft,
  toggleGroupProduct,
  useSuggestGroupStoryboard,
} from "../hooks";
import { ProductPicker } from "./ProductPicker";
import { SceneSlot } from "./SceneSlot";

export function GroupComboPanel({
  mainProduct,
  theme,
  notes,
  onUse,
  onClose,
}: {
  mainProduct: ProductOption;
  theme: string;
  notes: string;
  onUse: (url: string) => void;
  onClose: () => void;
}) {
  const [extras, setExtras] = useState<ProductOption[]>([]);
  const [sceneCount, setSceneCount] = useState(3);
  const [drafts, setDrafts] = useState<SceneDraft[]>([]);
  const { suggestGroup, suggestingGroup } = useSuggestGroupStoryboard();
  const { startCombo } = useStartComboPhoto();
  const group = [mainProduct, ...extras];
  const sources = group.map((p) => p.image).filter((u): u is string => !!u);
  const withoutPhoto = group.filter((p) => !p.image).map((p) => p.kode);
  const ready = sources.length >= 2;

  async function handleStoryboard() {
    try {
      const result = await suggestGroup({
        productKodes: group.map((p) => p.kode),
        theme,
        extraNotes: notes,
        sceneCount,
      });
      setDrafts((prev) =>
        Array.from({ length: sceneCount }, (_, i) => {
          const s = result.scenes[i];
          return s ? { label: s.label, scene: s.sceneIdea } : (prev[i] ?? { scene: "" });
        }),
      );
      toast.success("Arahan tiap foto sudah diisi. Periksa dulu, lalu buat satu per satu.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Alur cerita gagal dibuat. Coba lagi.");
    }
  }

  function updateScene(index: number, scene: string) {
    setDrafts((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], scene };
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-aurum-border p-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-aurum-text">Foto gabungan beberapa produk</p>
        <button
          type="button"
          aria-label="Tutup foto gabungan"
          onClick={onClose}
          className="text-aurum-text-muted hover:text-aurum-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="text-xs text-aurum-text-muted">
        Model dari tiap produk tampil bersama dalam satu foto. Makin banyak orang, makin besar
        kemungkinan wajah atau baju sedikit berbeda, jadi periksa dulu sebelum dipakai.
      </p>
      <div className="flex flex-wrap gap-1">
        {group.map((p) => (
          <span
            key={p.kode}
            className="flex items-center gap-1 rounded-full border border-aurum-border px-2 py-0.5 text-xs text-aurum-text"
          >
            {p.kode}
            {p.kode !== mainProduct.kode && (
              <button
                type="button"
                aria-label={`Hapus ${p.kode}`}
                onClick={() => setExtras((prev) => toggleGroupProduct(prev, p, mainProduct.kode))}
                className="text-aurum-text-muted hover:text-aurum-text"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}
      </div>
      <ProductPicker
        inputId="group-product"
        label={`Tambah produk lain (maks ${MAX_GROUP_EXTRAS})`}
        selected={null}
        selectedKodes={group.map((p) => p.kode)}
        onSelect={(p) => setExtras((prev) => toggleGroupProduct(prev, p, mainProduct.kode))}
      />
      {withoutPhoto.length > 0 && (
        <p className="text-xs text-aurum-accent">
          {withoutPhoto.join(", ")} belum punya foto utama, jadi tidak ikut digabung.
        </p>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <Label htmlFor="group-scene-count">Jumlah foto</Label>
          <Select
            id="group-scene-count"
            value={sceneCount}
            onChange={(e) => setSceneCount(Number(e.target.value))}
          >
            {GROUP_SCENE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          loading={suggestingGroup}
          disabled={group.length < 2}
          onClick={handleStoryboard}
        >
          {!suggestingGroup && <Sparkles className="h-3.5 w-3.5" />}
          Buat Alur Cerita dari AI
        </Button>
      </div>
      {!ready && (
        <p className="text-xs text-aurum-text-muted">
          Pilih minimal 2 produk yang punya foto utama.
        </p>
      )}
      <div className="flex flex-col gap-2">
        {Array.from({ length: sceneCount }, (_, i) => (
          <SceneSlot
            key={`group-scene-${i + 1}`}
            id={`group-scene-${i}`}
            label={`Foto gabungan ${i + 1}`}
            previewUrl={null}
            draft={drafts[i]}
            disabled={!ready}
            confirmTitle="Buat foto gabungan?"
            onChange={(scene) => updateScene(i, scene)}
            onStart={(scene) => startCombo({ sourceImageUrls: sources, sceneDescription: scene })}
            onUse={onUse}
          />
        ))}
      </div>
    </div>
  );
}
