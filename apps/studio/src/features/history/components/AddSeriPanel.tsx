import { Button, Fold } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AddWarna } from "../../../shared/components/ui/AddWarna";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { PhotoSlot } from "../../../shared/components/ui/PhotoSlot";
import { PinCheckbox } from "../../../shared/components/ui/PinCheckbox";
import { usePhotoUpload } from "../../../shared/lib/usePhotoUpload";
import {
  COST_PER_PHOTO,
  canAddSeriDraft,
  doublePayWarning,
  formatRp,
  type GenerationSet,
  isSameWarna,
  MAX_ADD_SERI,
  mainWarna,
  missingWarna,
  readySeriEntries,
  type SeriDraft,
  setUsesPin,
  useAddSeri,
  useProductColors,
} from "../hooks";

export function AddSeriPanel({ set, defaultOpen }: { set: GenerationSet; defaultOpen?: boolean }) {
  const [drafts, setDrafts] = useState<SeriDraft[]>([]);
  const [usePin, setUsePin] = useState(() => setUsesPin(set));
  const { addSeri, adding } = useAddSeri();
  const navigate = useNavigate();
  const productColors = useProductColors(set.product_kode);
  const main = mainWarna(set, productColors);
  const colors = missingWarna(productColors, set).filter((w) => !isSameWarna(w, main.warna));
  const typed = drafts.map((d) => d.warna).filter((w) => !colors.includes(w));
  const ready = readySeriEntries(drafts);
  const full = drafts.length >= MAX_ADD_SERI;
  const photos = ready.length * 2;
  const { upload, isUploading, uploading } = usePhotoUpload((warna, image) =>
    setDrafts((all) => {
      if (all.some((d) => d.warna === warna)) {
        return all.map((d) => (d.warna === warna ? { ...d, image } : d));
      }
      // A colour that was removed meanwhile must not come back as a paid photo.
      return colors.includes(warna) && canAddSeriDraft(all, warna)
        ? [...all, { warna, image }]
        : all;
    }),
  );
  const remove = (warna: string) => setDrafts((all) => all.filter((d) => d.warna !== warna));

  async function handleSubmit() {
    const cost = `Perkiraan biaya ${formatRp(photos * COST_PER_PHOTO)}, dipotong dari saldo fal.ai.`;
    const risk = doublePayWarning(
      ready.map((r) => r.warna),
      main,
    );
    const ok = await confirmDialog({
      title: `Tambah ${ready.length} warna seri (${photos} foto)?`,
      description: risk ? `${risk} ${cost}` : cost,
      confirmLabel: risk ? "Udah dicek, buat foto" : "Ya, buat foto",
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
    <Fold
      title="Tambah warna seri"
      defaultOpen={defaultOpen}
      summary={photos > 0 ? `${photos} foto` : undefined}
    >
      <p className="mb-3 text-sm font-semibold text-aurum-text-muted">
        Isi foto flat-lay warna yang mau ditambah, maksimal {MAX_ADD_SERI} warna.{" "}
        {main.warna
          ? `${main.warna} nggak ada di sini karena ${main.sure ? "" : "kayaknya "}udah jadi foto utama. Kalau bukan, tambahin lewat Warna lain.`
          : "Warna yang udah jadi foto utama nggak perlu diisi lagi."}
      </p>
      <div className="flex flex-wrap gap-3">
        {[...colors, ...typed].map((warna) => {
          const image = drafts.find((d) => d.warna === warna)?.image ?? null;
          const isTyped = !colors.includes(warna);
          return (
            <div key={warna} className="w-[84px]">
              <PhotoSlot
                className="h-28 w-full"
                label="Depan"
                name={warna}
                value={image}
                disabled={full && !image && !isTyped}
                uploading={isUploading(warna)}
                onFiles={([file]) => file && upload(warna, file)}
                onClear={() => remove(warna)}
              />
              <p className="mt-1 break-words text-center text-sm font-bold text-aurum-text">
                {warna}
              </p>
              {isTyped && !image && (
                <button
                  type="button"
                  aria-label={`Hapus warna ${warna}`}
                  disabled={isUploading(warna)}
                  onClick={() => remove(warna)}
                  className="min-h-11 w-full text-sm font-bold text-aurum-text-muted underline underline-offset-4 disabled:opacity-40"
                >
                  Hapus
                </button>
              )}
            </div>
          );
        })}
      </div>
      <AddWarna
        label="Nama warna seri baru"
        taken={[...colors, ...typed]}
        disabled={full}
        onAdd={(name) => setDrafts((all) => [...all, { warna: name.trim(), image: null }])}
      />
      <PinCheckbox className="my-2" checked={usePin} onChange={setUsePin} />
      <Button
        type="button"
        className="w-full sm:w-auto"
        loading={adding}
        disabled={ready.length === 0 || uploading}
        onClick={handleSubmit}
      >
        Buat Foto Seri
      </Button>
      {uploading ? (
        <p className="mt-2 text-sm text-aurum-text-muted">Foto masih diupload, tunggu dulu.</p>
      ) : (
        typed.length > 0 &&
        ready.length === 0 && (
          <p className="mt-2 text-sm text-aurum-text-muted">
            Upload foto flat-lay untuk tiap warna dulu.
          </p>
        )
      )}
    </Fold>
  );
}
