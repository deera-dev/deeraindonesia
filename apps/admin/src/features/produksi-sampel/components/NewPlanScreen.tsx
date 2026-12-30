import { Button } from "@deera/shared/components/aurum";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useMemo, useState } from "react";
import { usePhotoUploads } from "../hooks";
import type { BahanItemFoto, NewPlan, Sampel } from "../schema";
import { markedZones, modelNotes, onlyMarked, type ProductLike, productFotos } from "../utils";
import BahanSearch from "./BahanSearch";
import { cardCls, chipCls, labelCls } from "./chip";
import ModelPicker from "./ModelPicker";
import PhotoRow from "./PhotoRow";
import PlanScreen from "./PlanScreen";

type Mode = "baru" | "ulang";

export default function NewPlanScreen({
  products,
  sampels,
  lastSizes,
  saving,
  onSave,
  onClose,
}: {
  products: ProductLike[];
  sampels: Sampel[];
  lastSizes: Record<string, string[]>;
  saving: boolean;
  onSave: (plan: NewPlan) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<Mode>("baru");
  const [model, setModel] = useState<ProductLike | null>(null);
  const [bahan, setBahan] = useState<BahanItemFoto[]>([]);
  const [withSampel, setWithSampel] = useState(false);
  const [tried, setTried] = useState(false);
  const photos = usePhotoUploads();
  const repeat = mode === "ulang";
  const notes = useMemo(() => (model ? modelNotes(sampels, model.kode) : {}), [model, sampels]);
  const noteCount = markedZones(notes).length;
  const empty = !repeat && photos.items.length === 0 && bahan.length === 0;
  const hint =
    photos.failed && !repeat
      ? "Ada foto yang gagal dikirim. Hapus, lalu pilih lagi."
      : photos.busy && !repeat
        ? "Fotonya masih dikirim, tunggu sebentar."
        : repeat && !model
          ? "Pilih dulu model yang mau diulang."
          : empty
            ? "Isi foto atau bahannya dulu, salah satu aja cukup."
            : null;

  function save() {
    setTried(true);
    if (hint) return;
    onSave({
      tanggal: localDateStr(),
      bahanItems: bahan,
      ...(repeat && model
        ? {
            fotos: productFotos(model),
            repeat: { id: model.id, kode: model.kode },
            notes: onlyMarked(notes),
            withSampel,
          }
        : { fotos: photos.urls }),
    });
  }

  return (
    <PlanScreen
      title="Rencana baru"
      onBack={onClose}
      footer={
        <>
          <p
            role="status"
            className={`flex-[1_1_180px] font-body text-sm font-semibold ${
              tried && hint ? "text-aurum-warning" : "text-aurum-text-muted"
            }`}
          >
            {tried && hint
              ? hint
              : repeat
                ? "Warna, ukuran, dan jumlah diisi nanti pas potong."
                : "Cukup foto atau bahan. Sisanya nyusul."}
          </p>
          <Button loading={saving} onClick={save}>
            Simpan rencana
          </Button>
        </>
      }
    >
      <div className={`max-w-2xl ${repeat && !model ? "lg:max-w-none" : "lg:max-w-6xl"}`}>
        <div role="group" aria-label="Jenis rencana" className="flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            aria-pressed={!repeat}
            className={chipCls(!repeat)}
            onClick={() => setMode("baru")}
          >
            Model baru
          </button>
          <button
            type="button"
            aria-pressed={repeat}
            className={chipCls(repeat)}
            onClick={() => setMode("ulang")}
          >
            Ulang model lama
          </button>
        </div>

        {repeat && !model && <ModelPicker products={products} onPick={setModel} />}

        {repeat && model && (
          <div className={`${cardCls} mb-3 flex items-center gap-4`}>
            {model.image && (
              <img
                src={cldUrl(model.image, { width: 220, height: 290, crop: "fill" })}
                alt=""
                className="shrink-0 w-20 h-28 rounded-2xl object-cover"
              />
            )}
            <div className="flex-1 min-w-0 font-body">
              <p className="text-lg font-bold text-aurum-text">Model {model.kode}</p>
              <p className="text-sm text-aurum-text-muted">
                {noteCount > 0
                  ? `Foto dan catatan ${noteCount} bagian ikut disalin.`
                  : "Fotonya ikut disalin. Catatan per bagian belum ada."}
              </p>
              {(lastSizes[model.kode]?.length ?? 0) > 0 && (
                <p className="text-sm text-aurum-text-muted">
                  Dulu dipotong {lastSizes[model.kode]!.join(", ")}.
                </p>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={() => setModel(null)}>
              Ganti
            </Button>
          </div>
        )}

        {(!repeat || model) && (
          <div
            className={`${cardCls} space-y-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start`}
          >
            {!repeat && (
              <div>
                <p className={labelCls}>Foto model atau kain</p>
                <PhotoRow
                  items={photos.items}
                  onAdd={photos.add}
                  onRemove={photos.remove}
                  label="Tambah foto rencana"
                />
              </div>
            )}
            <div>
              <p className={labelCls}>{repeat ? "Bahan barunya" : "Bahan"}</p>
              <BahanSearch value={bahan} onChange={setBahan} />
              {repeat && bahan.length === 0 && (
                <p className="mt-2 font-body text-sm text-aurum-text-muted">
                  Belum tau bahannya? Simpan aja dulu.
                </p>
              )}
            </div>
            {repeat && (
              <div>
                <p className={labelCls}>Perlu sampel dulu?</p>
                <div role="group" aria-label="Perlu sampel dulu?" className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={!withSampel}
                    className={chipCls(!withSampel)}
                    onClick={() => setWithSampel(false)}
                  >
                    Langsung siap potong
                  </button>
                  <button
                    type="button"
                    aria-pressed={withSampel}
                    className={chipCls(withSampel)}
                    onClick={() => setWithSampel(true)}
                  >
                    Bikin sampel dulu
                  </button>
                </div>
                <p className="mt-2 font-body text-sm text-aurum-text-muted">
                  Kalau modelnya berubah dikit, tandain di foto Work Order habis ini.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </PlanScreen>
  );
}
