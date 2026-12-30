import { ChoiceChips } from "@deera/shared/components/aurum";
import { useEffect, useState } from "react";
import { Input } from "../../../shared/components/ui/Field";
import { PhotoSlot } from "../../../shared/components/ui/PhotoSlot";
import { usePhotoUpload } from "../../../shared/lib/usePhotoUpload";
import { type GenerateForm, type GenerateFormApi, mainWarnaWarning } from "../hooks";
import { DetailPhotos } from "./DetailPhotos";
import { OtherColors } from "./OtherColors";

type SlotKey = keyof GenerateForm["productImages"];

const SERI = "seri:";

export function PhotoBoard({
  api,
  onUploading,
}: {
  api: GenerateFormApi;
  onUploading?: (uploading: boolean) => void;
}) {
  const { form } = api;
  const [pickMain, setPickMain] = useState(false);
  const images = form.productImages;
  const warna = api.product?.warna ?? [];
  const { upload, isUploading, uploading } = usePhotoUpload((key, url) => {
    if (key.startsWith(SERI)) api.setSeriImage(key.slice(SERI.length), url);
    else api.setImage(key as SlotKey, url);
  });
  const warning = mainWarnaWarning(form.productWarna, warna);

  useEffect(() => {
    onUploading?.(uploading);
    return () => onUploading?.(false);
  }, [uploading, onUploading]);

  function fillMain(first: SlotKey, files: File[]) {
    const [file, second] = files;
    if (file) upload(first, file);
    if (second && first === "front") upload("back", second);
  }

  const mainName = form.productWarna.trim() || "Warna utama";

  return (
    <div className="flex flex-col gap-2">
      <section aria-label="Foto produk" className="rounded-[22px] bg-aurum-surface p-3.5">
        <p className="mb-1 text-sm font-semibold text-aurum-text-muted">
          Tap kotaknya buat masukin foto.
        </p>

        <div
          className="flex items-center gap-3 py-2"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const files = Array.from(e.dataTransfer.files);
            fillMain(
              "front",
              files.filter((f) => f.type.startsWith("image/")),
            );
          }}
        >
          <div className="min-w-0 flex-1">
            {warna.length > 0 ? (
              <>
                <p className="break-words text-base font-extrabold text-aurum-text">{mainName}</p>
                <p className="text-sm font-semibold text-aurum-text-muted">warna utama</p>
                {warna.length > 1 && (
                  <button
                    type="button"
                    aria-expanded={pickMain}
                    disabled={uploading}
                    onClick={() => setPickMain((v) => !v)}
                    className="min-h-11 text-left text-sm font-bold text-aurum-text underline underline-offset-4 disabled:opacity-40"
                  >
                    Ganti warna utama
                  </button>
                )}
              </>
            ) : (
              <label className="block text-sm font-semibold text-aurum-text-muted">
                Warna foto utama
                <Input
                  className="mt-1"
                  placeholder="HITAM, boleh kosong"
                  value={form.productWarna}
                  onChange={(e) => api.setProductWarna(e.target.value)}
                />
              </label>
            )}
          </div>
          {(["front", "back"] as const).map((key) => (
            <PhotoSlot
              key={key}
              label={key === "front" ? "Depan" : "Belakang"}
              value={images[key]}
              uploading={isUploading(key)}
              onFiles={(files) => fillMain(key, files)}
              onClear={() => api.setImage(key, null)}
            />
          ))}
        </div>

        {warning && (
          <p role="status" className="pb-2 text-sm font-semibold text-aurum-warning">
            {warning}
          </p>
        )}

        {pickMain && !uploading && (
          <div className="pb-3">
            {!warning && (
              <p className="mb-2 text-sm font-semibold text-aurum-text-muted">
                Di katalog, foto utama selalu dikasih nama {warna[0]}.
              </p>
            )}
            <ChoiceChips
              label="Warna foto utama"
              hideLabel
              options={warna.map((w) => ({ value: w, label: w }))}
              value={[form.productWarna]}
              onToggle={(w) => {
                api.pickMainWarna(w);
                setPickMain(false);
              }}
            />
          </div>
        )}

        <DetailPhotos
          images={images}
          isUploading={isUploading}
          onFile={upload}
          onClear={(key) => api.setImage(key, null)}
        />
      </section>

      <OtherColors
        api={api}
        isUploading={(name) => isUploading(SERI + name)}
        onFile={(name, file) => upload(SERI + name, file)}
      />
    </div>
  );
}
