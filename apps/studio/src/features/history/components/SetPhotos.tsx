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

/** Clean photo grid. Checking, fixing, saving and deleting happen in the viewer. */
export function SetPhotos({ set, gens }: { set: GenerationSet; gens: Generation[] }) {
  const wide = useWideScreen();
  const [openId, setOpenId] = useState<string | null>(null);
  const [fixing, setFixing] = useState(false);
  const [comparing, setComparing] = useState(false);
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

  const url = gen?.output_image_url;
  const canFix = !!gen && canRegenerate(gen, set.status);
  const menu: MoreMenuItem[] = [];
  if (url) menu.push({ label: "Buka ukuran asli", onSelect: () => openTab(url) });
  if (gen?.video_status === "completed" && gen.video_url) {
    const video = gen.video_url;
    menu.push({ label: "Buka video", onSelect: () => openTab(video) });
  }
  if (gen && canDelete(gen, set.status) && deletingId !== gen.id) {
    menu.push({ label: "Hapus foto", onSelect: () => handleDelete(gen), danger: true });
  }

  return (
    <>
      <PhotoGrid columns={2}>
        {gens.map((g) => (
          <GenerationTile
            key={g.id}
            gen={g}
            selected={wide && openId === g.id}
            onOpen={() => {
              setFixing(false);
              setComparing(false);
              setOpenId(g.id);
            }}
          />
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
            <Button variant="outline" onClick={() => setComparing(true)}>
              <History className="h-4 w-4" aria-hidden="true" />
              Lihat versi sebelumnya
            </Button>
          )
        }
        footer={
          gen && (
            <>
              {canFix && (
                <Button variant="highlight" className="flex-1" onClick={() => setFixing(true)}>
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
        {fixing && gen && canFix ? (
          <RegeneratePanel
            key={gen.id}
            gen={gen}
            setId={set.id}
            initialUsePin={setUsesPin(set)}
            onClose={() => setFixing(false)}
          />
        ) : (
          comparing &&
          gen?.previous && (
            <PreviousPhotoPanel
              key={gen.id}
              set={set}
              gen={gen}
              previous={gen.previous}
              onClose={() => setComparing(false)}
            />
          )
        )}
      </PhotoViewer>
    </>
  );
}
