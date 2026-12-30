import { Button, PhotoGrid } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { Download, History, RefreshCw } from "lucide-react";
import { useState } from "react";
import { MoreMenu, type MoreMenuItem } from "../../../shared/components/MoreMenu";
import { PhotoViewer, type ViewerPhoto } from "../../../shared/components/PhotoViewer";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { downloadImage } from "../../../shared/lib/download";
import {
  canDelete,
  canRegenerate,
  downloadFileName,
  type Generation,
  type GenerationSet,
  generationLabel,
  setUsesPin,
  sourcePhoto,
  useDeleteGeneration,
} from "../hooks";
import { GenerationTile } from "./GenerationTile";
import { PhotoActions } from "./PhotoActions";
import { PreviousPhotoPanel } from "./PreviousPhotoPanel";
import { RegeneratePanel } from "./RegeneratePanel";

const openTab = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

function viewerPhoto(set: GenerationSet, gen: Generation): ViewerPhoto {
  return {
    id: gen.id,
    label: generationLabel(gen),
    url: gen.output_image_url,
    thumb: gen.output_thumb_url,
    source: sourcePhoto(set, gen),
    message:
      gen.status === "failed"
        ? `Gagal. ${gen.error_message || "Tidak ada detail error dari server."}`
        : undefined,
  };
}

type Panel = { kind: "fix" | "previous"; from: "tile" | "viewer" };

const videoUrl = (gen: Generation) => (gen.video_status === "completed" ? gen.video_url : null);

/** Photos with their buttons right under them. A tap on a photo opens it large. */
export function SetPhotos({ set, gens }: { set: GenerationSet; gens: Generation[] }) {
  const wide = useWideScreen();
  const [openId, setOpenId] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const { deleteGeneration, deletingId } = useDeleteGeneration();
  const gen = gens.find((g) => g.id === openId);

  async function handleDelete(target: Generation) {
    const ok = await confirmDialog({
      title: `Hapus foto ${generationLabel(target)}?`,
      description: set.published_at
        ? "Foto ini dihapus dari set. Katalog belum berubah sampai kamu tekan Pasang Ulang."
        : "Foto ini dihapus dari set dan tidak bisa dikembalikan.",
      confirmLabel: "Ya, hapus",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteGeneration(target.id);
      setOpenId(null);
      toast.success("Foto dihapus");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal hapus foto");
    }
  }

  function openPanel(kind: Panel["kind"], id: string) {
    setPanel({ kind, from: "tile" });
    setOpenId(id);
  }

  function closePanel() {
    if (panel?.from === "tile") setOpenId(null);
    setPanel(null);
  }

  const deletable = (g: Generation) => canDelete(g, set.status) && deletingId !== g.id;

  function actionsFor(g: Generation) {
    const image = g.output_image_url;
    const clip = videoUrl(g);
    return (
      <PhotoActions
        label={generationLabel(g)}
        onFix={canRegenerate(g, set.status) ? () => openPanel("fix", g.id) : undefined}
        onPrevious={g.previous ? () => openPanel("previous", g.id) : undefined}
        onVideo={clip ? () => openTab(clip) : undefined}
        onDownload={image ? () => downloadImage(image, downloadFileName(set, g)) : undefined}
        onDelete={deletable(g) ? () => handleDelete(g) : undefined}
      />
    );
  }

  const url = gen?.output_image_url;
  const video = gen && videoUrl(gen);
  const canFix = !!gen && canRegenerate(gen, set.status);
  const menu: MoreMenuItem[] = [];
  if (url) menu.push({ label: "Buka ukuran asli", onSelect: () => openTab(url) });
  if (video) menu.push({ label: "Buka video", onSelect: () => openTab(video) });
  if (gen && deletable(gen)) {
    menu.push({ label: "Hapus foto", onSelect: () => handleDelete(gen), danger: true });
  }

  return (
    <>
      <PhotoGrid columns={2}>
        {gens.map((g) => (
          <div key={g.id} className="min-w-0">
            <GenerationTile
              gen={g}
              selected={wide && openId === g.id}
              onOpen={() => {
                setPanel(null);
                setOpenId(g.id);
              }}
            />
            {actionsFor(g)}
          </div>
        ))}
      </PhotoGrid>
      <PhotoViewer
        dock
        photos={gens.map((g) => viewerPhoto(set, g))}
        id={gen?.id ?? null}
        onMove={setOpenId}
        onClose={() => setOpenId(null)}
        extra={
          gen?.previous && (
            <Button
              variant="outline"
              onClick={() => setPanel({ kind: "previous", from: "viewer" })}
            >
              <History className="h-4 w-4" aria-hidden="true" />
              Lihat versi sebelumnya
            </Button>
          )
        }
        footer={
          gen && (
            <>
              {canFix && (
                <Button
                  variant="highlight"
                  className="flex-1"
                  onClick={() => setPanel({ kind: "fix", from: "viewer" })}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Generate Ulang
                </Button>
              )}
              {url && (
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => downloadImage(url, downloadFileName(set, gen))}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Unduh
                </Button>
              )}
              {menu.length > 0 && (
                <MoreMenu label={`Aksi ${generationLabel(gen)}`} title="Pilihan" items={menu} />
              )}
            </>
          )
        }
      >
        {panel?.kind === "fix" && gen && canFix ? (
          <RegeneratePanel
            key={gen.id}
            gen={gen}
            setId={set.id}
            initialUsePin={setUsesPin(set)}
            onClose={closePanel}
          />
        ) : (
          panel?.kind === "previous" &&
          gen?.previous && (
            <PreviousPhotoPanel
              key={gen.id}
              set={set}
              gen={gen}
              previous={gen.previous}
              onClose={closePanel}
            />
          )
        )}
      </PhotoViewer>
    </>
  );
}
