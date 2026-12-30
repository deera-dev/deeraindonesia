import { ChoiceChips, Fold } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useEffect, useState } from "react";
import { AddWarna } from "../../../shared/components/ui/AddWarna";
import { Input } from "../../../shared/components/ui/Field";
import { PhotoSlot } from "../../../shared/components/ui/PhotoSlot";
import { usePhotoUpload } from "../../../shared/lib/usePhotoUpload";
import {
  type GenerateForm,
  type GenerateFormApi,
  IMAGE_SLOTS,
  MAX_SERI,
  mainWarnaWarning,
  seriWarnaOptions,
} from "../hooks";

type SlotKey = keyof GenerateForm["productImages"];

const DETAIL_SLOTS = IMAGE_SLOTS.filter((s) => s.detail);
const SERI = "seri:";

export function PhotoBoard({
  api,
  onUploading,
}: {
  api: GenerateFormApi;
  onUploading?: (uploading: boolean) => void;
}) {
  const { form } = api;
  const wide = useWideScreen(TABLE_WIDTH);
  const [pickMain, setPickMain] = useState(false);
  const images = form.productImages;
  const warna = api.product?.warna ?? [];
  const seri = seriWarnaOptions(form, warna);
  const full = form.seriEntries.length >= MAX_SERI;
  const detailCount = DETAIL_SLOTS.filter((s) => images[s.key]).length;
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
          Tap kotaknya buat masukin foto. Warna yang kosong dilewatin.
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
          <div className="min-w-0 flex-1 lg:w-60 lg:flex-none">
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

        <div className="lg:grid lg:grid-cols-2 lg:gap-x-8 2xl:grid-cols-3">
          {seri.map((s) => (
            <div
              key={s.warna}
              className="flex items-center gap-3 border-t border-aurum-border py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="break-words text-base font-extrabold text-aurum-text">{s.warna}</p>
                {s.back && (
                  <p className="text-sm font-semibold text-aurum-text-muted">
                    Foto belakangnya disimpan, kepakai kalau jadi warna utama lagi.
                  </p>
                )}
                {s.typed && (
                  <button
                    type="button"
                    aria-label={`Hapus warna ${s.warna}`}
                    disabled={isUploading(SERI + s.warna)}
                    onClick={() => api.removeSeri(s.warna)}
                    className="min-h-11 text-left text-sm font-bold text-aurum-text-muted underline underline-offset-4 disabled:opacity-40"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <PhotoSlot
                label="Depan"
                name={`Depan ${s.warna}`}
                value={s.image}
                disabled={full && !s.image && !s.typed}
                uploading={isUploading(SERI + s.warna)}
                onFiles={([file]) => file && upload(SERI + s.warna, file)}
                onClear={() =>
                  s.typed ? api.setSeriImage(s.warna, null) : api.removeSeri(s.warna)
                }
              />
            </div>
          ))}
        </div>

        <div className="border-t border-aurum-border pt-2">
          <AddWarna
            label="Nama warna seri"
            taken={[form.productWarna, ...seri.map((s) => s.warna)]}
            disabled={full}
            onAdd={api.addSeri}
          />
          <p className="text-sm font-semibold text-aurum-text-muted">
            {full
              ? `Udah penuh, maksimal ${MAX_SERI} warna tambahan.`
              : `Tiap warna tambahan jadi 2 foto, maksimal ${MAX_SERI} warna.`}
          </p>
        </div>
      </section>

      <Fold
        title="Foto detail"
        defaultOpen={wide}
        summary={detailCount > 0 ? `${detailCount} terisi` : "Boleh kosong"}
      >
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-[repeat(auto-fill,minmax(104px,1fr))]">
          {DETAIL_SLOTS.map((s) => (
            <div key={s.key} className="min-w-0">
              <PhotoSlot
                className="h-auto w-full aspect-[3/4]"
                label={s.label.replace("Detail ", "")}
                name={s.label}
                value={images[s.key]}
                uploading={isUploading(s.key)}
                onFiles={([file]) => file && upload(s.key, file)}
                onClear={() => api.setImage(s.key, null)}
              />
              {s.hint && (
                <p className="mt-1 text-sm leading-snug text-aurum-text-muted">{s.hint}</p>
              )}
            </div>
          ))}
        </div>
      </Fold>
    </div>
  );
}
