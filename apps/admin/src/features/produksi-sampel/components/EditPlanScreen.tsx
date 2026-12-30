import { Button } from "@deera/shared/components/aurum";
import { useState } from "react";
import { usePhotoUploads } from "../hooks";
import type { BahanItemFoto, PlanEdit, Sampel } from "../schema";
import { planTitle } from "../utils";
import BahanSearch from "./BahanSearch";
import { cardCls, labelCls } from "./chip";
import PhotoRow from "./PhotoRow";
import PlanScreen from "./PlanScreen";

export default function EditPlanScreen({
  sampel,
  saving,
  onSave,
  onClose,
}: {
  sampel: Sampel;
  saving: boolean;
  onSave: (edit: PlanEdit) => void;
  onClose: () => void;
}) {
  const forSampel = sampel.status === "draft";
  const photos = usePhotoUploads((forSampel ? sampel.foto : sampel.model_foto) ?? []);
  const [bahan, setBahan] = useState<BahanItemFoto[]>(sampel.bahan_items ?? []);

  return (
    <PlanScreen
      title={forSampel ? "Ubah foto sampel" : "Ubah rencana"}
      note={planTitle(sampel)}
      onBack={onClose}
      footer={
        <>
          <p className="flex-1 font-body text-sm font-semibold text-aurum-text-muted">
            {photos.busy
              ? "Fotonya masih dikirim, tunggu sebentar."
              : photos.failed
                ? "Ada foto yang gagal dikirim. Hapus, lalu pilih lagi."
                : ""}
          </p>
          <Button
            loading={saving}
            disabled={photos.busy || photos.failed}
            onClick={() => onSave({ fotos: photos.urls, bahanItems: bahan })}
          >
            Simpan perubahan
          </Button>
        </>
      }
    >
      <div
        className={`${cardCls} max-w-2xl space-y-5 ${
          forSampel
            ? "lg:max-w-none"
            : "lg:max-w-6xl lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start"
        }`}
      >
        <div>
          <p className={labelCls}>{forSampel ? "Foto sampel" : "Foto model atau kain"}</p>
          <PhotoRow
            items={photos.items}
            onAdd={photos.add}
            onRemove={photos.remove}
            label="Tambah foto"
          />
        </div>
        {!forSampel && (
          <div>
            <p className={labelCls}>Bahan</p>
            <BahanSearch value={bahan} onChange={setBahan} />
          </div>
        )}
      </div>
    </PlanScreen>
  );
}
