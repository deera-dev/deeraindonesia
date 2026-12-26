import { Badge, type TabItem, Tabs } from "@deera/shared/components/aurum";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { downloadImage } from "../../../shared/lib/download";
import {
  canRegenerate,
  collagePhotos,
  displayLabel,
  downloadFileName,
  formatDate,
  formatRp,
  type GenerationSet,
  isRunning,
  STATUS_LABELS,
  STATUS_TONE,
  sortGenerations,
  useProductPhotos,
} from "../hooks";
import { AddSeriPanel } from "./AddSeriPanel";
import { CollagePanel } from "./CollagePanel";
import { GenerationTile } from "./GenerationTile";
import { LineupPanel } from "./LineupPanel";
import { RegeneratePanel } from "./RegeneratePanel";
import { SetActions } from "./SetActions";
import { TransferPanel } from "./TransferPanel";

type DetailTab = "foto" | "seri" | "kolase" | "jejer";
type Panel = { kind: "transfer" } | { kind: "regen"; id: string } | null;

export function GenerationSetDetail({ set }: { set: GenerationSet }) {
  const gens = sortGenerations(set.ai_generations);
  const [tab, setTab] = useState<DetailTab>("foto");
  const [panel, setPanel] = useState<Panel>(null);
  const running = isRunning(set.status);
  const { photos: productPhotos } = useProductPhotos(set.product_kode);
  const canCollage = !running && collagePhotos(gens).length + productPhotos.length >= 2;

  const tabs: TabItem<DetailTab>[] = [
    { value: "foto", label: "Foto" },
    ...(running ? [] : [{ value: "seri" as const, label: "Warna Seri" }]),
    ...(canCollage ? [{ value: "kolase" as const, label: "Kolase" }] : []),
    ...(running ? [] : [{ value: "jejer" as const, label: "Jejer Warna" }]),
  ];
  const activeTab = tabs.some((t) => t.value === tab) ? tab : "foto";
  const regenGen =
    panel?.kind === "regen" && !running ? gens.find((g) => g.id === panel.id) : undefined;
  const backToPhotos = () => setTab("foto");

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl text-aurum-text">{displayLabel(set)}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge status={STATUS_TONE[set.status]}>{STATUS_LABELS[set.status]}</Badge>
            {!set.product_kode && <Badge status="neutral">Sampel</Badge>}
            {set.published_at && (
              <Badge status="success">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Terpasang {formatDate(set.published_at)}
              </Badge>
            )}
          </div>
        </div>
        <SetActions
          set={set}
          onTransfer={() => {
            setTab("foto");
            setPanel({ kind: "transfer" });
          }}
        />
      </div>

      <div className="mb-4">
        <Tabs tabs={tabs} value={activeTab} onChange={setTab} label="Bagian hasil foto" />
      </div>

      <div role="tabpanel" aria-label={tabs.find((t) => t.value === activeTab)?.label}>
        {activeTab === "foto" && (
          <>
            {running && (
              <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-aurum-accent/30 bg-aurum-accent/[0.05] px-3 py-2 text-sm text-aurum-text">
                <Loader2
                  className="h-4 w-4 animate-spin text-aurum-accent-hover"
                  aria-hidden="true"
                />
                Set ini belum selesai. Buka progresnya supaya foto yang tersisa ikut dibuat.
                <Link
                  to="/generate"
                  search={{ set: set.id }}
                  className="font-medium text-aurum-accent hover:underline"
                >
                  Lihat progres
                </Link>
              </div>
            )}
            {panel?.kind === "transfer" && set.product_kode && (
              <TransferPanel set={set} onClose={() => setPanel(null)} />
            )}
            {regenGen && (
              <RegeneratePanel
                key={regenGen.id}
                gen={regenGen}
                setId={set.id}
                onClose={() => setPanel(null)}
              />
            )}
            <p className="mb-4 text-sm text-aurum-text-muted">
              Biaya foto: {formatRp(set.total_cost)}
              {set.video_cost !== null && <> · Biaya video: {formatRp(set.video_cost)}</>} · Dibuat{" "}
              {formatDate(set.created_at)}
            </p>
            {gens.length === 0 ? (
              <p className="text-sm text-aurum-text-muted">Set ini belum punya gambar.</p>
            ) : (
              <div className="flex flex-wrap gap-4">
                {gens.map((gen) => {
                  const url = gen.output_image_url;
                  return (
                    <div key={gen.id} className="w-[calc(50%-0.5rem)] sm:w-40">
                      <GenerationTile
                        gen={gen}
                        onDownload={
                          url ? () => downloadImage(url, downloadFileName(set, gen)) : undefined
                        }
                        onRegenerate={
                          canRegenerate(gen, set.status)
                            ? () => setPanel({ kind: "regen", id: gen.id })
                            : undefined
                        }
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
        {activeTab === "seri" && <AddSeriPanel set={set} onClose={backToPhotos} />}
        {activeTab === "kolase" && (
          <CollagePanel set={set} productPhotos={productPhotos} onClose={backToPhotos} />
        )}
        {activeTab === "jejer" && <LineupPanel set={set} onClose={backToPhotos} />}
      </div>
    </div>
  );
}
