import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { X } from "lucide-react";
import { type ReactNode, useState } from "react";
import { PhotoSlot } from "../../../shared/components/ui/PhotoSlot";
import { usePhotoUpload } from "../../../shared/lib/usePhotoUpload";
import { cn } from "../../../shared/lib/utils";
import {
  cloudinaryThumb,
  collagePhotos,
  type GenerationSet,
  generationLabel,
  generationPickKey,
  type ProductPhoto,
  pickCollagePhoto,
  pickFromKey,
  productPhotoPickKey,
  useCreateCollage,
} from "../hooks";
import { CollageInfoFields, useCollageInfo } from "./CollageInfoFields";

const SIDE = ["Kiri", "Kanan"];

interface Choice {
  key: string;
  label: string;
  thumb: string;
}

interface Props {
  set: GenerationSet;
  productPhotos: ProductPhoto[];
  onClose: () => void;
}

export function CollagePanel({ set, productPhotos, onClose }: Props) {
  const generated: Choice[] = collagePhotos(set.ai_generations).map((gen) => ({
    key: generationPickKey(gen.id),
    label: generationLabel(gen),
    thumb: gen.output_thumb_url ?? gen.output_image_url ?? "",
  }));
  const fromProduct: Choice[] = productPhotos.map((p) => ({
    key: productPhotoPickKey(p.url),
    label: p.label,
    thumb: p.thumb,
  }));
  const [picked, setPicked] = useState<string[]>([]);
  const [uploads, setUploads] = useState<Choice[]>([]);
  const { upload, uploading } = usePhotoUpload((_, url) => {
    const key = productPhotoPickKey(url);
    setUploads((all) => [
      ...all,
      { key, label: `Foto HP ${all.length + 1}`, thumb: cloudinaryThumb(url) },
    ]);
    setPicked((p) => (p.length < 2 ? [...p, key] : p));
  });
  const pick = (key: string) => setPicked((p) => pickCollagePhoto(p, key));
  const info = useCollageInfo(set.product_kode);
  const { createCollage, creating } = useCreateCollage();

  async function handleSubmit() {
    const [leftKey, rightKey] = picked;
    if (!leftKey || !rightKey) return;
    try {
      await createCollage({
        setId: set.id,
        left: pickFromKey(leftKey),
        right: pickFromKey(rightKey),
        kode: info.kode.trim() || undefined,
        size: info.size.trim() || undefined,
        showInfo: info.showInfo,
      });
      toast.success("Kolase jadi dan tersimpan di set ini.");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Kolase gagal dibuat. Coba lagi.");
    }
  }

  return (
    <div className="mb-4 rounded-[var(--radius-md)] bg-aurum-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-aurum-text">Kolase 2 foto: pilih foto kiri lalu foto kanan</p>
        <button
          type="button"
          aria-label="Tutup"
          onClick={onClose}
          className="text-aurum-text-muted hover:text-aurum-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-6">
        <div>
          {fromProduct.length > 0 && (
            <ChoiceGroup
              title="Foto di produk"
              choices={fromProduct}
              picked={picked}
              onPick={pick}
            />
          )}
          {generated.length > 0 && (
            <ChoiceGroup
              title={fromProduct.length > 0 ? "Hasil generate" : null}
              choices={generated}
              picked={picked}
              onPick={pick}
            />
          )}
          <ChoiceGroup title="Foto dari HP" choices={uploads} picked={picked} onPick={pick}>
            <PhotoSlot
              className="h-28 w-20 lg:w-28"
              label="Upload"
              name="dari HP buat kolase"
              value={null}
              uploading={uploading}
              onFiles={([file]) => file && upload("collage", file)}
              onClear={() => {}}
            />
          </ChoiceGroup>
        </div>
        <div>
          <CollageInfoFields info={info} />
          <Button
            type="button"
            loading={creating}
            disabled={picked.length < 2 || !info.ready}
            onClick={handleSubmit}
          >
            Buat Kolase
          </Button>
          <p className="mt-2 text-xs text-aurum-text-muted">Gratis, tidak memakai saldo fal.ai.</p>
        </div>
      </div>
    </div>
  );
}

interface ChoiceGroupProps {
  title: string | null;
  choices: Choice[];
  picked: string[];
  onPick: (key: string) => void;
  children?: ReactNode;
}

function ChoiceGroup({ title, choices, picked, onPick, children }: ChoiceGroupProps) {
  return (
    <div className="mb-3">
      {title && <p className="mb-1.5 text-xs font-medium text-aurum-text-muted">{title}</p>}
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => {
          const index = picked.indexOf(choice.key);
          return (
            <button
              key={choice.key}
              type="button"
              aria-pressed={index !== -1}
              aria-label={`Pilih ${choice.label}`}
              onClick={() => onPick(choice.key)}
              className={cn(
                "relative w-20 overflow-hidden lg:w-28 rounded-[10px] border-2",
                index === -1 ? "border-transparent" : "border-aurum-accent",
              )}
            >
              <img
                src={choice.thumb}
                alt={choice.label}
                className="aspect-[3/4] w-full object-cover"
              />
              {index !== -1 && (
                <span className="absolute left-1 top-1 rounded bg-aurum-accent px-1 text-[10px] font-medium text-aurum-bg">
                  {SIDE[index]}
                </span>
              )}
            </button>
          );
        })}
        {children}
      </div>
    </div>
  );
}
