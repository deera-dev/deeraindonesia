import { Button, ChoiceChips } from "@deera/shared/components/aurum";
import { Plus } from "lucide-react";
import { useState } from "react";
import { AddWarna } from "../../../shared/components/ui/AddWarna";
import { PhotoSlot } from "../../../shared/components/ui/PhotoSlot";
import { type GenerateFormApi, MAX_SERI, otherWarna } from "../hooks";

/** Colours that join only when the user picks them. */
export function OtherColors({
  api,
  isUploading,
  onFile,
}: {
  api: GenerateFormApi;
  isUploading: (warna: string) => boolean;
  onFile: (warna: string, file: File) => void;
}) {
  const { form } = api;
  const [open, setOpen] = useState(false);
  const warna = api.product?.warna ?? [];
  const choices = otherWarna(form, warna);
  const full = form.seriEntries.length >= MAX_SERI;

  const typeName = (
    <AddWarna
      label="Nama warna seri"
      taken={[form.productWarna, ...warna, ...form.seriEntries.map((e) => e.warna)]}
      disabled={full}
      onAdd={api.addSeri}
    />
  );

  return (
    <section aria-label="Warna lain" className="rounded-[22px] bg-aurum-surface px-3.5 py-2">
      <div className="lg:grid lg:grid-cols-2 lg:gap-x-8 2xl:grid-cols-3">
        {form.seriEntries.map((s) => (
          <div key={s.warna} className="flex items-center gap-3 border-b border-aurum-border py-2">
            <div className="min-w-0 flex-1">
              <p className="break-words text-base font-extrabold text-aurum-text">{s.warna}</p>
              {!s.image && !isUploading(s.warna) && (
                <p className="text-sm font-semibold text-aurum-text-muted">
                  Belum ada foto, dilewatin.
                </p>
              )}
              {s.back && (
                <p className="text-sm font-semibold text-aurum-text-muted">
                  Foto belakangnya disimpan, kepakai kalau jadi warna utama lagi.
                </p>
              )}
              <button
                type="button"
                aria-label={`Hapus warna ${s.warna}`}
                disabled={isUploading(s.warna)}
                onClick={() => api.removeSeri(s.warna)}
                className="min-h-11 text-left text-sm font-bold text-aurum-text-muted underline underline-offset-4 disabled:opacity-40"
              >
                Hapus
              </button>
            </div>
            <PhotoSlot
              label="Depan"
              name={`Depan ${s.warna}`}
              value={s.image}
              uploading={isUploading(s.warna)}
              onFiles={([file]) => file && onFile(s.warna, file)}
              onClear={() => api.setSeriImage(s.warna, null)}
            />
          </div>
        ))}
      </div>

      {choices.length === 0 ? (
        typeName
      ) : (
        <>
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3"
            aria-expanded={open}
            disabled={full}
            onClick={() => setOpen((v) => !v)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah warna
          </Button>
          {open && !full && (
            <div className="pb-1">
              <ChoiceChips
                label="Warna produk ini"
                hideLabel
                options={choices.map((w) => ({ value: w, label: w }))}
                value={[]}
                onToggle={api.addSeri}
              />
              {typeName}
            </div>
          )}
        </>
      )}
      <p className="pb-1 text-sm font-semibold text-aurum-text-muted">
        {full
          ? `Udah penuh, maksimal ${MAX_SERI} warna tambahan.`
          : `Tiap warna tambahan jadi 2 foto, maksimal ${MAX_SERI} warna.`}
      </p>
    </section>
  );
}
