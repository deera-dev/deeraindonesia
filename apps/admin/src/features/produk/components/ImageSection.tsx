import { cldUrl } from "@deera/shared/lib/cloudinary";
import { MAX_IMAGE_MB } from "@deera/shared/lib/mediaUpload";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import type { ProcessImageResult } from "../utils";
import { processImageFile } from "../utils";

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

function StatusBadge({ status }: { status?: string }) {
  if (status !== "compressing") return null;
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
      <span className="text-[10px] text-white font-body tracking-[0.1em] uppercase animate-pulse px-2 text-center">
        Compressing...
      </span>
    </div>
  );
}

function SizeInfo({
  originalSizeMB,
  compressedSizeMB,
  compressed,
}: {
  originalSizeMB?: number;
  compressedSizeMB?: number;
  compressed?: boolean;
}) {
  if (!originalSizeMB) return null;
  if (!compressed) {
    return (
      <p className="mt-1 text-[10px] text-aurum-text-muted/70">{originalSizeMB.toFixed(2)} MB</p>
    );
  }
  return (
    <p className="mt-1 text-[10px] text-aurum-text-muted/70">
      {originalSizeMB.toFixed(2)} MB →{" "}
      <span className="text-aurum-success">{compressedSizeMB?.toFixed(2)} MB</span>
    </p>
  );
}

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

  const btnSmall =
    "px-2 py-1 font-body text-xs bg-aurum-surface border-2 border-aurum-border disabled:opacity-30 text-aurum-text hover:text-aurum-accent hover:border-aurum-accent transition";

  return (
    <>
      <div className="mb-8">
        <label className="block font-body text-sm tracking-[0.2em] text-aurum-text mb-3 uppercase">
          Foto Utama <span className="normal-case text-aurum-text-muted">(tampil di katalog)</span>
        </label>
        {mainImage ? (
          <div className="relative w-36 aspect-[3/4]">
            <img
              src={
                mainImage.type === "file"
                  ? mainImage.preview
                  : cldUrl(mainImage.url, { width: 400 })
              }
              alt="Preview"
              className="object-cover w-full h-full border-2 border-aurum-border"
            />
            <StatusBadge status={mainImage.type === "file" ? mainImage.status : undefined} />
            <button
              type="button"
              onClick={() => setMainImage(null)}
              disabled={saving || (mainImage.type === "file" && mainImage.status === "compressing")}
              className="absolute w-7 h-7 text-sm text-aurum-on-accent bg-aurum-danger border-none -top-2 -right-2 hover:bg-aurum-danger/90 transition flex items-center justify-center disabled:opacity-40"
            >
              ×
            </button>
          </div>
        ) : (
          <label className="flex w-36 aspect-[3/4] items-center justify-center border-2 border-dashed border-aurum-text-muted/70 hover:border-aurum-accent cursor-pointer font-body text-sm tracking-[0.15em] text-aurum-text-muted hover:text-aurum-accent transition uppercase flex-col gap-2">
            <span className="text-2xl">+</span>
            <span>Upload</span>
            <input type="file" accept="image/*" onChange={handleMainChange} className="hidden" />
          </label>
        )}
        {mainImage?.type === "file" && (
          <SizeInfo
            originalSizeMB={mainImage.originalSizeMB}
            compressedSizeMB={
              "compressedSizeMB" in mainImage ? mainImage.compressedSizeMB : undefined
            }
            compressed={"compressed" in mainImage ? mainImage.compressed : undefined}
          />
        )}
        {mainNotice && <p className="mt-1 text-xs text-aurum-warning max-w-xs">{mainNotice}</p>}
        {mainErr && <p className="mt-1 text-xs text-aurum-danger max-w-xs">{mainErr}</p>}
      </div>

      <div className="mb-8">
        <label className="block font-body text-sm tracking-[0.2em] text-aurum-text mb-3 uppercase">
          Foto Seri Warna{" "}
          <span className="normal-case text-aurum-text-muted">
            (opsional — 1 foto menampilkan semua warna)
          </span>
        </label>
        {seriWarnaImage ? (
          <div className="relative w-36 aspect-[3/4]">
            <img
              src={
                seriWarnaImage.type === "file"
                  ? seriWarnaImage.preview
                  : cldUrl(seriWarnaImage.url, { width: 400 })
              }
              alt="Preview"
              className="object-cover w-full h-full border-2 border-aurum-border"
            />
            <StatusBadge
              status={seriWarnaImage.type === "file" ? seriWarnaImage.status : undefined}
            />
            <button
              type="button"
              onClick={() => setSeriWarnaImage(null)}
              disabled={
                saving ||
                (seriWarnaImage.type === "file" && seriWarnaImage.status === "compressing")
              }
              className="absolute w-7 h-7 text-sm text-aurum-on-accent bg-aurum-danger border-none -top-2 -right-2 hover:bg-aurum-danger/90 transition flex items-center justify-center disabled:opacity-40"
            >
              ×
            </button>
          </div>
        ) : (
          <label className="flex w-36 aspect-[3/4] items-center justify-center border-2 border-dashed border-aurum-text-muted/70 hover:border-aurum-accent cursor-pointer font-body text-sm tracking-[0.15em] text-aurum-text-muted hover:text-aurum-accent transition uppercase flex-col gap-2">
            <span className="text-2xl">+</span>
            <span>Upload</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleSeriWarnaChange}
              className="hidden"
            />
          </label>
        )}
        {seriWarnaImage?.type === "file" && (
          <SizeInfo
            originalSizeMB={seriWarnaImage.originalSizeMB}
            compressedSizeMB={
              "compressedSizeMB" in seriWarnaImage ? seriWarnaImage.compressedSizeMB : undefined
            }
            compressed={"compressed" in seriWarnaImage ? seriWarnaImage.compressed : undefined}
          />
        )}
        {seriWarnaNotice && (
          <p className="mt-1 text-xs text-aurum-warning max-w-xs">{seriWarnaNotice}</p>
        )}
        {seriWarnaErr && <p className="mt-1 text-xs text-aurum-danger max-w-xs">{seriWarnaErr}</p>}
      </div>

      <div className="mb-8">
        <label className="block font-body text-sm tracking-[0.2em] text-aurum-text mb-3 uppercase">
          Foto Detail{" "}
          <span className="normal-case text-aurum-text-muted">({detailImages.length} foto)</span>
        </label>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {detailImages.map((img, idx) => (
            <div key={idx} className="relative aspect-[3/4]">
              <img
                src={img.type === "file" ? img.preview : cldUrl(img.url, { width: 300 })}
                alt={`Detail ${idx + 1}`}
                className="object-cover w-full h-full border-2 border-aurum-border"
              />
              <StatusBadge status={img.type === "file" ? img.status : undefined} />
              <div className="absolute top-1 left-1 px-1.5 py-0.5 font-body text-xs bg-aurum-surface border border-aurum-border text-aurum-text">
                {idx + 1}
              </div>
              <button
                type="button"
                onClick={() => removeDetail(idx)}
                disabled={saving || (img.type === "file" && img.status === "compressing")}
                className="absolute w-7 h-7 text-sm text-aurum-on-accent bg-aurum-danger -top-2 -right-2 hover:bg-aurum-danger/90 transition flex items-center justify-center disabled:opacity-40"
              >
                ×
              </button>
              <div className="absolute flex justify-between gap-1 bottom-1 left-1 right-1">
                <button
                  type="button"
                  onClick={() => moveDetail(idx, -1)}
                  disabled={idx === 0 || saving}
                  className={btnSmall}
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => moveDetail(idx, 1)}
                  disabled={idx === detailImages.length - 1 || saving}
                  className={btnSmall}
                >
                  →
                </button>
              </div>
            </div>
          ))}
          <label className="flex aspect-[3/4] items-center justify-center border-2 border-dashed border-aurum-text-muted/70 hover:border-aurum-accent cursor-pointer font-body text-sm text-aurum-text-muted hover:text-aurum-accent transition uppercase flex-col gap-2">
            <span className="text-2xl">+</span>
            <span>Tambah</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleDetailAdd}
              className="hidden"
            />
          </label>
        </div>
        {detailErr && <p className="mt-2 text-xs text-aurum-danger">{detailErr}</p>}
      </div>
    </>
  );
}
