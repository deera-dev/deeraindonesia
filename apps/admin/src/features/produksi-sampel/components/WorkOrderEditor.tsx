import { Button } from "@deera/shared/components/aurum";
import ScaleToFitPreview from "@deera/shared/components/ScaleToFitPreview";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { useMemo, useState } from "react";
import { useLogWorkOrder, useWorkOrder, useWorkOrderExport } from "../hooks";
import type { Sampel } from "../schema";
import {
  buildWoNotes,
  formatDisplayName,
  listAllWoFotos,
  MAX_WO_REF_FOTOS,
  planTitle,
  WO_ZONA,
} from "../utils";
import { cardCls, chipCls, labelCls } from "./chip";
import PartNoteCard from "./PartNoteCard";
import PhotoMarker from "./PhotoMarker";
import PlanScreen from "./PlanScreen";
import PrintPhotoPicker from "./PrintPhotoPicker";
import { WorkOrderContent, WorkOrderPhotoPage } from "./WorkOrderPaper";
import ZonaCropModal from "./ZonaCropModal";

export const MAX_WO_FOTOS = 2;

const clock = (d: Date) =>
  d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");

export default function WorkOrderEditor({
  sampel,
  onClose,
}: {
  sampel: Sampel;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const logWorkOrder = useLogWorkOrder();
  const wo = useWorkOrder(sampel);
  const forSampel = sampel.status === "planning";
  const [active, setActive] = useState<string | null>(null);
  const [cropKey, setCropKey] = useState<string | null>(null);
  const [showPaper, setShowPaper] = useState(false);
  const [mainFotos, setMainFotos] = useState(() => {
    const own = sampel.foto ?? [];
    const base = own.length > 0 || forSampel ? own : (sampel.model_foto ?? []);
    return base.slice(0, MAX_WO_FOTOS);
  });
  const [refChoice, setRefChoice] = useState<string[] | null>(null);

  const kind = forSampel ? "sampel" : "potong";
  const photos = useMemo(() => listAllWoFotos(sampel), [sampel]);
  const refCandidates = photos.filter((u) => !mainFotos.includes(u));
  const refs = (refChoice ?? refCandidates.slice(0, MAX_WO_REF_FOTOS)).filter((u) =>
    refCandidates.includes(u),
  );
  const { refFotos } = buildWoNotes(sampel, { excludeUrls: mainFotos, selected: refs });
  const hasPhotos = mainFotos.length > 0 || refFotos.length > 0;
  const parts = WO_ZONA.filter((z) => wo.zona[z.key]);
  const unused = WO_ZONA.filter((z) => !wo.zona[z.key]);
  const cropPart = WO_ZONA.find((z) => z.key === cropKey);

  const paper = useWorkOrderExport(`work-order-${kind}-${sampel.nomor}`, async () => {
    if (forSampel && !sampel.wo_sampel_at) return;
    try {
      await logWorkOrder({ sampel, sizes: wo.sizes, zonaCatatan: wo.zona });
    } catch {
      toast.warn("Work Order jadi, tapi belum kecatat di riwayat.");
    }
  });

  function ready(action: () => void) {
    if (forSampel && wo.sizes.length === 0) {
      toast.error("Pilih ukuran sampel dulu");
      setShowPaper(false);
      return;
    }
    action();
  }

  function remove(key: string, label: string) {
    const before = wo.zona;
    wo.removePart(key);
    if (active === key) setActive(null);
    toast.undo(`Catatan ${label} dihapus`, () => wo.setZona(before));
  }

  const status =
    wo.state === "failed"
      ? "Belum tersimpan. Cek internet, isinya aman di perangkat ini."
      : wo.state === "saving"
        ? "Menyimpan..."
        : wo.savedAt
          ? `Tersimpan ${clock(wo.savedAt)}`
          : "Tersimpan sendiri";

  return (
    <PlanScreen
      title={planTitle(sampel)}
      note={`Work Order ${kind}`}
      onBack={onClose}
      action={
        <Button variant="outline" size="sm" onClick={() => setShowPaper((v) => !v)}>
          {showPaper ? "Balik ngisi" : "Lihat kertas"}
        </Button>
      }
      footer={
        <>
          <p
            role="status"
            className={`flex-[1_1_160px] font-body text-sm font-semibold ${
              wo.state === "failed" ? "text-aurum-danger" : "text-aurum-text-muted"
            }`}
          >
            {status}
          </p>
          {wo.state === "failed" && (
            <Button variant="outline" size="sm" onClick={() => void wo.flush()}>
              Simpan lagi
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            disabled={paper.busy}
            onClick={() => ready(() => void paper.save())}
          >
            Unduh
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={paper.busy}
            onClick={() => ready(() => void paper.print())}
          >
            Cetak A4
          </Button>
          <Button size="sm" loading={paper.busy} onClick={() => ready(() => void paper.share())}>
            Bagikan
          </Button>
        </>
      }
    >
      {!showPaper && (
        <div className="lg:flex lg:items-start lg:gap-6">
          <div className="lg:sticky lg:top-0 lg:w-[42%] 2xl:w-[34%] lg:shrink-0">
            {photos.length > 0 ? (
              <>
                <PhotoMarker
                  photos={photos}
                  zona={wo.zona}
                  selected={active}
                  onMark={(key, crop) => {
                    wo.markPart(key, crop);
                    setActive(key);
                  }}
                  onSelect={setActive}
                />
                <p className="mt-2 text-center font-body text-sm text-aurum-text-muted">
                  Ketuk bagian yang mau dikasih catatan.
                </p>
              </>
            ) : (
              <p className={`${cardCls} font-body text-sm text-aurum-text-muted`}>
                Belum ada foto. Tambah lewat Ubah rencana, atau pilih bagiannya di bawah.
              </p>
            )}
          </div>

          <div className="flex-1 min-w-0 mt-5 lg:mt-0">
            <p className={labelCls}>{forSampel ? "Ukuran sampel" : "Ukuran potong"}</p>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={forSampel ? "Ukuran sampel" : "Ukuran potong"}
            >
              {SIZE_PRESETS.map(({ size }) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={wo.sizes.includes(size)}
                  className={chipCls(wo.sizes.includes(size))}
                  onClick={() =>
                    wo.setSizes(
                      SIZE_PRESETS.map((s) => s.size).filter((s) =>
                        s === size ? !wo.sizes.includes(s) : wo.sizes.includes(s),
                      ),
                    )
                  }
                >
                  {size}
                </button>
              ))}
            </div>
            {!forSampel && wo.sizes.length === 0 && (
              <p className="mt-2 font-body text-sm text-aurum-text-muted">
                Boleh kosong. Ukurannya bisa diisi pas potong.
              </p>
            )}

            <p className={`${labelCls} mt-5`}>Catatan per bagian</p>
            {parts.length > 0 && (
              <ul className="space-y-2 2xl:space-y-0 2xl:grid 2xl:grid-cols-2 2xl:gap-2 2xl:items-start">
                {parts.map((z) => (
                  <PartNoteCard
                    key={z.key}
                    label={z.label}
                    entry={wo.zona[z.key]!}
                    active={active === z.key}
                    onActivate={() => setActive(z.key)}
                    onChange={(patch) => wo.patchPart(z.key, patch)}
                    onRemove={() => remove(z.key, z.label)}
                    onCrop={photos.length > 0 ? () => setCropKey(z.key) : undefined}
                  />
                ))}
              </ul>
            )}
            {unused.length > 0 && (
              <div className="mt-3">
                <p className="font-body text-sm text-aurum-text-muted mb-2">
                  {parts.length > 0 ? "Bagian lain ikut foto." : "Semua ikut foto."} Tambah tanpa
                  potongan foto:
                </p>
                <div className="flex flex-wrap gap-2">
                  {unused.map((z) => (
                    <button
                      key={z.key}
                      type="button"
                      className={chipCls(false)}
                      onClick={() => {
                        wo.markPart(z.key, null);
                        setActive(z.key);
                      }}
                    >
                      + {z.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {sampel.perubahan && (
              <div className="mt-5">
                <p className={labelCls}>Catatan waktu diterima</p>
                <p className="font-body text-base text-aurum-text whitespace-pre-wrap">
                  {sampel.perubahan}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <div
        className={showPaper ? "max-w-3xl mx-auto" : "fixed -left-[10000px] top-0 w-[700px]"}
        aria-hidden={!showPaper}
      >
        {showPaper && photos.length > 0 && (
          <details className={`${cardCls} mb-4`}>
            <summary className="min-h-11 flex items-center font-body text-sm font-bold cursor-pointer">
              Ganti foto yang dicetak
            </summary>
            <PrintPhotoPicker
              title="Foto utama"
              photos={photos}
              selected={mainFotos}
              max={MAX_WO_FOTOS}
              onChange={setMainFotos}
            />
            <PrintPhotoPicker
              title="Foto referensi"
              photos={refCandidates}
              selected={refs}
              max={MAX_WO_REF_FOTOS}
              onChange={setRefChoice}
            />
          </details>
        )}
        <ScaleToFitPreview key={showPaper ? "view" : "hidden"} contentWidth={700}>
          <div ref={paper.paperRef}>
            <WorkOrderContent
              sampel={sampel}
              fotos={mainFotos}
              refFotos={refFotos}
              sizes={wo.sizes}
              zona={wo.zona}
              creatorName={formatDisplayName(user?.user_metadata?.full_name || user?.email)}
              photosOnPage2={hasPhotos}
            />
          </div>
        </ScaleToFitPreview>
        {hasPhotos && (
          <div className="mt-4">
            <ScaleToFitPreview key={showPaper ? "view2" : "hidden2"} contentWidth={700}>
              <div ref={paper.photoRef}>
                <WorkOrderPhotoPage sampel={sampel} fotos={mainFotos} refFotos={refFotos} />
              </div>
            </ScaleToFitPreview>
          </div>
        )}
      </div>

      {cropPart && (
        <ZonaCropModal
          zonaLabel={cropPart.label}
          photos={photos}
          initialUrl={wo.zona[cropPart.key]?.crop?.url}
          initialCrop={wo.zona[cropPart.key]?.crop}
          onCancel={() => setCropKey(null)}
          onConfirm={(crop) => {
            wo.patchPart(cropPart.key, { crop });
            setCropKey(null);
          }}
        />
      )}
    </PlanScreen>
  );
}
