import { type ChipItem, OneLineChips } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { ReuseForOtherCode } from "../../reuse";
import {
  collagePhotos,
  displayLabel,
  formatDate,
  formatRp,
  type GenerationSet,
  isRunning,
  type SetTab,
  setTodo,
  sortGenerations,
  useProductPhotos,
} from "../hooks";
import { AddSeriPanel } from "./AddSeriPanel";
import { CollagePanel } from "./CollagePanel";
import { LineupPanel } from "./LineupPanel";
import { SetBar } from "./SetBar";
import { SetHeader } from "./SetHeader";
import { SetPhotos } from "./SetPhotos";
import { TransferPanel } from "./TransferPanel";
import { usePublishFlow } from "./usePublishFlow";

export function GenerationSetDetail({
  set,
  startTab = "foto",
}: {
  set: GenerationSet;
  startTab?: SetTab;
}) {
  const gens = sortGenerations(set.ai_generations);
  const [tab, setTab] = useState(startTab);
  const [moving, setMoving] = useState(false);
  const wide = useWideScreen(TABLE_WIDTH);
  const running = isRunning(set.status);
  const { photos: productPhotos } = useProductPhotos(set.product_kode);
  const { run: publish, publishing } = usePublishFlow(set);
  const canCollage = !running && collagePhotos(gens).length + productPhotos.length >= 2;

  const tabs: ChipItem<SetTab>[] = [
    { value: "foto", label: "Foto" },
    ...(canCollage ? [{ value: "kolase" as const, label: "Kolase" }] : []),
    ...(running ? [] : [{ value: "jejer" as const, label: "Jejer Warna" }]),
  ];
  const activeTab = tabs.some((t) => t.value === tab) ? tab : "foto";
  const backToPhotos = () => setTab("foto");
  const status =
    setTodo(set) ?? (set.published_at ? `Terpasang ${formatDate(set.published_at)}` : "");

  const runningNote = running && (
    <div className="aurum-tile aurum-tile--lime mb-3 flex items-center gap-3 text-base font-semibold">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      Belum selesai
      <Link
        to="/generate"
        search={{ set: set.id }}
        className="ml-auto flex min-h-11 items-center rounded-full bg-aurum-on-tile px-4 text-sm font-bold text-aurum-lime"
      >
        Lihat progres
      </Link>
    </div>
  );
  const noPhotos = (
    <p className="py-6 text-base text-aurum-text-muted">Set ini belum punya gambar.</p>
  );
  const costNote = (
    <p className="px-1 text-sm text-aurum-text-muted">
      Biaya foto {formatRp(set.total_cost)}
      {set.video_cost !== null && <>, biaya video {formatRp(set.video_cost)}</>}. Dibuat{" "}
      {formatDate(set.created_at)}.
    </p>
  );

  return (
    <div>
      <SetHeader
        title={displayLabel(set)}
        status={gens.length === 0 ? "Belum ada foto" : status}
        actions={
          set.product_kode
            ? [
                ...(set.published_at
                  ? [{ label: "Pasang Ulang", onSelect: publish, busy: publishing }]
                  : []),
                { label: "Pindah Produk", onSelect: () => setMoving(true) },
              ]
            : []
        }
      />

      {tabs.length > 1 && (
        <div className="mb-3">
          <OneLineChips
            mode="radio"
            items={tabs}
            value={activeTab}
            onChange={setTab}
            label="Bagian hasil foto"
          />
        </div>
      )}

      <div role="tabpanel" aria-label={tabs.find((t) => t.value === activeTab)?.label}>
        {activeTab === "foto" && wide && (
          <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 [[data-dock]_&]:grid-cols-1">
            <div className="min-w-0">
              {runningNote}
              {gens.length === 0 ? noPhotos : <SetPhotos set={set} gens={gens} />}
            </div>
            <div className="flex min-w-0 flex-col gap-3">
              {!running && <SetBar set={set} publishing={publishing} onPublish={publish} aside />}
              {!running && gens.length > 0 && <AddSeriPanel set={set} defaultOpen />}
              {!running && gens.length > 0 && set.product_kode && (
                <ReuseForOtherCode setId={set.id} />
              )}
              {gens.length > 0 && costNote}
            </div>
          </div>
        )}
        {activeTab === "foto" && !wide && (
          <>
            {runningNote}
            {gens.length === 0 ? (
              noPhotos
            ) : (
              <div className="flex flex-col gap-3">
                <SetPhotos set={set} gens={gens} />
                {!running && <AddSeriPanel set={set} />}
                {!running && set.product_kode && <ReuseForOtherCode setId={set.id} />}
                {costNote}
              </div>
            )}
            {!running && <SetBar set={set} publishing={publishing} onPublish={publish} />}
          </>
        )}
        {activeTab === "kolase" && (
          <CollagePanel set={set} productPhotos={productPhotos} onClose={backToPhotos} />
        )}
        {activeTab === "jejer" && <LineupPanel set={set} onClose={backToPhotos} />}
      </div>

      {moving && set.product_kode && <TransferPanel set={set} onClose={() => setMoving(false)} />}
    </div>
  );
}
