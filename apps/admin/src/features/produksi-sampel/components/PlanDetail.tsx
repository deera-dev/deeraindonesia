import { Button, OverflowMenu, type OverflowMenuItem } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useState } from "react";
import PhotoLightbox from "../../../shared/components/PhotoLightbox";
import type { ProduksiBatch } from "../../produksi-record";
import { type CutInput, useSampelProduksi } from "../hooks";
import type { Decision, Sampel } from "../schema";
import {
  buildJejak,
  isSedangDibuat,
  markedZones,
  type NextStepKey,
  type ProductLike,
  planFotos,
  planTitle,
  STAGES,
  stageNote,
  stageOf,
  WO_ZONA,
} from "../utils";
import CutPanel from "./CutPanel";
import { cardCls, labelCls } from "./chip";
import DecisionPanel from "./DecisionPanel";
import PlanScreen from "./PlanScreen";

/** Photos on the left, the rest of the card on the right. The last row takes what the photos need. */
const PHOTOS_BESIDE_XL =
  "xl:space-y-0 xl:grid xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] xl:grid-rows-[repeat(4,auto)_1fr] xl:gap-x-6 xl:[&>*]:col-start-2 xl:[&>*]:!mb-5";
const PHOTOS_BESIDE_2XL =
  "2xl:space-y-0 2xl:grid 2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] 2xl:grid-rows-[repeat(4,auto)_1fr] 2xl:gap-x-6 2xl:[&>*]:col-start-2 2xl:[&>*]:!mb-5";
const PHOTOS_XL = "xl:!col-start-1 xl:row-start-1 xl:row-span-5";
const PHOTOS_2XL = "2xl:!col-start-1 2xl:row-start-1 2xl:row-span-5";

export default function PlanDetail({
  sampel,
  products,
  lastBatch,
  busy,
  menu,
  onBack,
  onStep,
  onDecide,
  onCut,
  onOpenWo,
}: {
  sampel: Sampel;
  products: ProductLike[];
  lastBatch: ProduksiBatch | null;
  busy: boolean;
  menu: OverflowMenuItem[];
  onBack: () => void;
  onStep: (key: NextStepKey, sampel: Sampel) => void;
  onDecide: (sampel: Sampel, decision: Decision) => void;
  onCut: (sampel: Sampel, input: CutInput) => void;
  onOpenWo: (sampel: Sampel) => void;
}) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const produksi = useSampelProduksi(sampel.status === "approved" ? sampel.id : null);
  const isWide = useWideScreen(TABLE_WIDTH);
  const stage = stageOf(sampel);
  const stageIndex = STAGES.findIndex((s) => s.key === stage);
  const fotos = planFotos(sampel);
  const images = fotos.map((u) => cldUrl(u, { width: 1400 }));
  const bahan = (sampel.bahan_items ?? []).map((b) => b?.nama_bahan).filter(Boolean);
  const marked = markedZones(sampel.wo_catatan_zona);
  // Cutting fills a form, every other step is a question with a button or two.
  const isCutting = stage === "siap";
  const besidePhotos = isCutting ? PHOTOS_BESIDE_2XL : PHOTOS_BESIDE_XL;
  const step = (key: NextStepKey) => () => onStep(key, sampel);

  return (
    <PlanScreen
      title={planTitle(sampel)}
      note={[bahan.join(", ") || "Bahan belum dipilih", stageNote(sampel)].join(" · ")}
      onBack={onBack}
      action={<OverflowMenu label={`Aksi lain untuk ${planTitle(sampel)}`} items={menu} />}
    >
      {stage && (
        <ol className="flex gap-1.5 mb-4 max-w-3xl" aria-label="Tahap">
          {STAGES.map((s, i) => (
            <li
              key={s.key}
              aria-current={i === stageIndex ? "step" : undefined}
              className={`flex-1 font-body text-xs sm:text-sm font-bold ${
                i === stageIndex ? "text-aurum-text" : "text-aurum-text-muted"
              }`}
            >
              <span
                aria-hidden="true"
                className={`block h-1.5 mb-1.5 rounded-full ${
                  i < stageIndex ? "bg-aurum-accent" : i === stageIndex ? s.tile : "bg-aurum-border"
                }`}
              />
              {s.label}
            </li>
          ))}
        </ol>
      )}

      <div className="lg:flex lg:items-start lg:gap-5">
        <section
          aria-label="Langkah sekarang"
          className={`${cardCls} ${
            isCutting ? "lg:flex-[1.2]" : "lg:flex-none lg:w-[400px] 2xl:w-[440px]"
          } min-w-0 mb-4 lg:mb-0`}
        >
          {stage === "rencana" && (
            <>
              <h2 className="font-body text-xl font-bold leading-tight mb-3">
                Mau mulai sampelnya?
              </h2>
              <div className="flex flex-wrap gap-2">
                <Button className="flex-1" loading={busy} onClick={step("mulai")}>
                  Mulai sampel
                </Button>
                {sampel.is_repeat && (
                  <Button
                    variant="outline"
                    className="flex-1"
                    disabled={busy}
                    onClick={step("siap")}
                  >
                    Langsung siap potong
                  </Button>
                )}
              </div>
            </>
          )}
          {stage === "sampel" && isSedangDibuat(sampel) && (
            <>
              <h2 className="font-body text-xl font-bold leading-tight mb-3">
                Sampelnya lagi dijahit
              </h2>
              <div className="flex flex-wrap gap-2">
                <Button className="flex-1" loading={busy} onClick={step("jadi")}>
                  Foto sampel jadi
                </Button>
                {sampel.is_repeat && (
                  <Button
                    variant="outline"
                    className="flex-1"
                    disabled={busy}
                    onClick={step("siap")}
                  >
                    Langsung siap potong
                  </Button>
                )}
              </div>
            </>
          )}
          {stage === "sampel" && !isSedangDibuat(sampel) && (
            <DecisionPanel
              held={sampel.status === "ditahan"}
              saving={busy}
              onDecide={(d) => onDecide(sampel, d)}
            />
          )}
          {stage === "siap" && (
            <CutPanel
              sampel={sampel}
              products={products}
              lastBatch={lastBatch}
              saving={busy}
              onCut={(input) => onCut(sampel, input)}
            />
          )}
          {stage === "potong" && (
            <>
              <h2 className="font-body text-xl font-bold leading-tight mb-2">Udah dipotong</h2>
              <p className="font-body text-base text-aurum-text-muted">
                Lanjutannya ada di Batch Produksi dan Jahit.
              </p>
            </>
          )}
          {!stage && (
            <>
              <h2 className="font-body text-xl font-bold leading-tight mb-2">Ditolak</h2>
              <p className="font-body text-base text-aurum-text-muted">
                {sampel.rejection_note || "Alasannya nggak ditulis."}
              </p>
            </>
          )}
        </section>

        <div
          className={`${cardCls} lg:flex-1 min-w-0 space-y-5 ${fotos.length > 0 ? besidePhotos : ""}`}
        >
          <div>
            <p className={labelCls}>Work Order</p>
            <p className="font-body text-base text-aurum-text mb-3">
              {marked.length > 0
                ? `Catatan di ${WO_ZONA.filter((z) => marked.includes(z.key))
                    .map((z) => z.label.toLowerCase())
                    .join(", ")}.`
                : "Belum ada catatan, semua ikut foto."}
            </p>
            <Button variant="outline" onClick={() => onOpenWo(sampel)}>
              Buka Work Order
            </Button>
          </div>
          {fotos.length > 0 && (
            <div className={isCutting ? PHOTOS_2XL : PHOTOS_XL}>
              <p className={labelCls}>Foto</p>
              <div className="flex flex-wrap gap-2 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
                {fotos.map((u, i) => (
                  <button
                    key={u}
                    type="button"
                    aria-label={`Lihat foto ${i + 1}`}
                    onClick={() => setLightbox(i)}
                    className="w-20 h-28 lg:w-full lg:h-auto lg:aspect-[3/4] rounded-2xl overflow-hidden bg-aurum-surface-raised"
                  >
                    <img
                      src={cldUrl(
                        u,
                        isWide
                          ? { width: 480, height: 640, crop: "fill" }
                          : { width: 180, height: 250, crop: "fill" },
                      )}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
          {[
            { label: "Yang perlu diubah", text: sampel.perubahan },
            { label: "Catatan waktu ditahan", text: sampel.ditahan_note },
          ].map(({ label, text }) =>
            text ? (
              <div key={label}>
                <p className={labelCls}>{label}</p>
                <p className="font-body text-base text-aurum-text whitespace-pre-wrap">{text}</p>
              </div>
            ) : null,
          )}
          <details open={isWide || undefined}>
            <summary className="min-h-11 flex items-center cursor-pointer font-body text-sm font-bold text-aurum-text-muted">
              Perjalanan
            </summary>
            <ol aria-label="Perjalanan" className="space-y-2 pt-1">
              {buildJejak(sampel, produksi).map((j) => (
                <li key={j.label} className="flex gap-3 font-body text-sm">
                  <span
                    aria-hidden="true"
                    className={`mt-1 w-3 h-3 shrink-0 rounded-full ${
                      j.done ? "bg-aurum-accent" : "border-2 border-aurum-border-strong"
                    }`}
                  />
                  <span className="min-w-0">
                    <span className={j.done ? "text-aurum-text" : "text-aurum-text-muted"}>
                      {j.label}
                    </span>
                    {j.sub && (
                      <span className="block text-aurum-text-muted break-words">{j.sub}</span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </details>
        </div>
      </div>

      <PhotoLightbox
        images={images}
        index={lightbox}
        onClose={() => setLightbox(null)}
        onNavigate={(d: number) =>
          setLightbox((i) => Math.min(Math.max((i ?? 0) + d, 0), images.length - 1))
        }
      />
    </PlanScreen>
  );
}
