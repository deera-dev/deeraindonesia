import { fieldLabelClass } from "@deera/shared/components/aurum";
import { MAX_IMAGE_MB } from "@deera/shared/lib/mediaUpload";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import type { ProcessImageResult } from "../utils";
import { processImageFile } from "../utils";
import PhotoField, { MoveButtons, PhotoPreview, UploadTile } from "./PhotoField";

export interface UrlImageState {
  type: "url";
  url: string;
}

export interface CompressingImageState {
  type: "file";
  file: File;
  preview: string;
  status: "compressing";
  originalSizeMB: number;
  _key?: File;
}

export type ImageState =
  | UrlImageState
  | CompressingImageState
  | (ProcessImageResult & { _key?: File });

export interface ImageSectionProps {
  mainImage: ImageState | null;
  setMainImage: (v: ImageState | null) => void;
  seriWarnaImage: ImageState | null;
  setSeriWarnaImage: (v: ImageState | null) => void;
  detailImages: ImageState[];
  setDetailImages: Dispatch<SetStateAction<ImageState[]>>;
  saving: boolean;
}

export default function ImageSection({
  mainImage,
  setMainImage,
  seriWarnaImage,
  setSeriWarnaImage,
  detailImages,
  setDetailImages,
  saving,
}: ImageSectionProps) {
  const [mainNotice, setMainNotice] = useState("");
  const [mainErr, setMainErr] = useState("");
  const [seriWarnaNotice, setSeriWarnaNotice] = useState("");
  const [seriWarnaErr, setSeriWarnaErr] = useState("");
  const [detailErr, setDetailErr] = useState("");

  async function handleMainChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMainErr("");
    setMainNotice("");

    const originalSizeMB = file.size / (1024 * 1024);
    if (originalSizeMB > MAX_IMAGE_MB) {
      setMainImage({
        type: "file",
        file,
        preview: URL.createObjectURL(file),
        status: "compressing",
        originalSizeMB,
      });
    }

    const processed = await processImageFile(file, {
      onNotice: setMainNotice,
      onError: setMainErr,
    });
    setMainImage(processed);
    if (processed) setMainNotice("");
  }

  async function handleSeriWarnaChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSeriWarnaErr("");
    setSeriWarnaNotice("");

    const originalSizeMB = file.size / (1024 * 1024);
    if (originalSizeMB > MAX_IMAGE_MB) {
      setSeriWarnaImage({
        type: "file",
        file,
        preview: URL.createObjectURL(file),
        status: "compressing",
        originalSizeMB,
      });
    }

    const processed = await processImageFile(file, {
      onNotice: setSeriWarnaNotice,
      onError: setSeriWarnaErr,
    });
    setSeriWarnaImage(processed);
    if (processed) setSeriWarnaNotice("");
  }

  async function handleDetailAdd(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
    setDetailErr("");

    const placeholders: Array<CompressingImageState | null> = files.map((file) => {
      const originalSizeMB = file.size / (1024 * 1024);
      if (originalSizeMB <= MAX_IMAGE_MB) return null;
      return {
        type: "file",
        file,
        preview: URL.createObjectURL(file),
        status: "compressing",
        originalSizeMB,
        _key: file,
      };
    });
    const activePlaceholders = placeholders.filter((p): p is CompressingImageState => p !== null);
    if (activePlaceholders.length) {
      setDetailImages((prev) => [...prev, ...activePlaceholders]);
    }

    const results = await Promise.all(
      files.map((file) => processImageFile(file, { onError: setDetailErr })),
    );

    setDetailImages((prev) => {
      const placeholderKeys = new Set(activePlaceholders.map((p) => p._key));
      const withoutPlaceholders = prev.filter(
        (img) => !("_key" in img && img._key && placeholderKeys.has(img._key)),
      );
      return [
        ...withoutPlaceholders,
        ...results.filter((r): r is ProcessImageResult => r !== null),
      ];
    });
  }

  function removeDetail(idx: number) {
    setDetailImages((prev) => prev.filter((_, i) => i !== idx));
  }
  function moveDetail(idx: number, dir: number) {
    setDetailImages((prev) => {
      const arr = [...prev];
      const ni = idx + dir;
      if (ni < 0 || ni >= arr.length) return arr;
      [arr[idx], arr[ni]] = [arr[ni]!, arr[idx]!];
      return arr;
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 max-w-sm">
        <PhotoField
          label="Foto utama"
          removeLabel="Hapus foto utama"
          image={mainImage}
          notice={mainNotice}
          error={mainErr}
          saving={saving}
          onFiles={handleMainChange}
          onRemove={() => setMainImage(null)}
        />
        <PhotoField
          label="Foto semua warna"
          removeLabel="Hapus foto semua warna"
          image={seriWarnaImage}
          notice={seriWarnaNotice}
          error={seriWarnaErr}
          saving={saving}
          onFiles={handleSeriWarnaChange}
          onRemove={() => setSeriWarnaImage(null)}
        />
      </div>

      <div>
        <span className={fieldLabelClass}>Foto detail ({detailImages.length} foto)</span>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3">
          {detailImages.map((img, idx) => (
            <PhotoPreview
              key={idx}
              image={img}
              alt={`Detail ${idx + 1}`}
              removeLabel={`Hapus foto detail ${idx + 1}`}
              width={300}
              saving={saving}
              onRemove={() => removeDetail(idx)}
            >
              <MoveButtons
                name={`foto detail ${idx + 1}`}
                first={idx === 0}
                last={idx === detailImages.length - 1}
                saving={saving}
                onMove={(dir) => moveDetail(idx, dir)}
              />
            </PhotoPreview>
          ))}
          <UploadTile label="Tambah" multiple onFiles={handleDetailAdd} />
        </div>
        {detailErr && (
          <p role="alert" className="mt-2 font-body text-sm font-semibold text-aurum-danger">
            {detailErr}
          </p>
        )}
      </div>
    </div>
  );
}
