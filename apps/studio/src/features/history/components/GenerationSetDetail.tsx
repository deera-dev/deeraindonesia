import { Badge, type ChipItem, OneLineChips } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { downloadImage } from "../../../shared/lib/download";
import {
  canDelete,
  canRegenerate,
  collagePhotos,
  displayLabel,
  downloadFileName,
  formatDate,
  formatRp,
  type Generation,
  type GenerationSet,
  isRunning,
  roleLabel,
  STATUS_LABELS,
  STATUS_TONE,
  setUsesPin,
  sortGenerations,
  useDeleteGeneration,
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

  const tabs: ChipItem<DetailTab>[] = [
    { value: "foto", label: "Foto" },
    ...(running ? [] : [{ value: "seri" as const, label: "Warna Seri" }]),
    ...(canCollage ? [{ value: "kolase" as const, label: "Kolase" }] : []),
    ...(running ? [] : [{ value: "jejer" as const, label: "Jejer Warna" }]),
  ];
  const activeTab = tabs.some((t) => t.value === tab) ? tab : "foto";
  const regenGen =
    panel?.kind === "regen" && !running ? gens.find((g) => g.id === panel.id) : undefined;
  const backToPhotos = () => setTab("foto");
  const { deleteGeneration, deletingId } = useDeleteGeneration();

  async function handleDelete(gen: Generation) {
    const ok = await confirmDialog({
      title: `Hapus foto ${roleLabel(gen.image_role)}?`,
      description: set.published_at
        ? "Foto ini dihapus dari set. Katalog belum berubah sampai kamu tekan Pasang Ulang."
        : "Foto ini dihapus dari set dan tidak bisa dikembalikan.",
      confirmLabel: "Ya, hapus",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteGeneration(gen.id);
      if (panel?.kind === "regen" && panel.id === gen.id) setPanel(null);
      toast.success("Foto dihapus");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal hapus foto");
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-col items-start gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] leading-tight text-aurum-text">
            {displayLabel(set)}
          </h1>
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
        <OneLineChips
          mode="radio"
          items={tabs}
          value={activeTab}
          onChange={setTab}
          label="Bagian hasil foto"
        />
      </div>

      <div role="tabpanel" aria-label={tabs.find((t) => t.value === activeTab)?.label}>
        {activeTab === "foto" && (
          <>
            {running && (
              <div className="aurum-tile aurum-tile--lime mb-4 flex items-center gap-3 text-sm font-semibold">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Belum selesai
                <Link
                  to="/generate"
                  search={{ set: set.id }}
                  className="ml-auto flex min-h-10 items-center rounded-full bg-aurum-on-tile px-4 font-bold text-aurum-lime"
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
                initialUsePin={setUsesPin(set)}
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
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {gens.map((gen) => {
                  const url = gen.output_image_url;
                  return (
                    <div key={gen.id} className="min-w-0">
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
                        onDelete={canDelete(gen, set.status) ? () => handleDelete(gen) : undefined}
                        deleting={deletingId === gen.id}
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
