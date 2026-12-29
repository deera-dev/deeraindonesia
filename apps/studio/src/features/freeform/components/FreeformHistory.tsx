import { Button, GroupLabel, PhotoGrid, PhotoTile } from "@deera/shared/components/aurum";
import { Download } from "lucide-react";
import { useState } from "react";
import { MoreMenu } from "../../../shared/components/MoreMenu";
import { PhotoViewer } from "../../../shared/components/PhotoViewer";
import { downloadImage } from "../../../shared/lib/download";
import { downloadName, type FreeformItem, useFreeformHistory } from "../hooks";

export function FreeformHistory({
  onResume,
  onReusePrompt,
  onReusePhoto,
}: {
  onResume: (id: string) => void;
  onReusePrompt: (prompt: string) => void;
  onReusePhoto: (url: string) => void;
}) {
  const { items, loading, error } = useFreeformHistory();
  const [openId, setOpenId] = useState<string | null>(null);
  const viewable = items.filter((i) => i.output_image_url || i.status === "failed");
  const item = viewable.find((i) => i.id === openId);
  const url = item?.output_image_url;

  function open(target: FreeformItem) {
    if (viewable.includes(target)) setOpenId(target.id);
    else onResume(target.id);
  }

  return (
    <section aria-label="Riwayat">
      <GroupLabel>Yang pernah dibuat</GroupLabel>
      {error ? (
        <p className="px-1 text-sm text-aurum-danger">
          Riwayat gagal dimuat. Coba muat ulang halaman.
        </p>
      ) : loading ? (
        <p className="px-1 text-sm text-aurum-text-muted">Memuat...</p>
      ) : items.length === 0 ? (
        <p className="px-1 text-sm text-aurum-text-muted">Belum ada gambar yang pernah dibuat.</p>
      ) : (
        <PhotoGrid>
          {items.map((i) => (
            <PhotoTile
              key={i.id}
              photo={i.output_thumb_url ?? i.output_image_url}
              title={<span className="line-clamp-2 text-[13px]">{i.prompt}</span>}
              label={
                i.status === "failed" ? "Gagal" : i.output_image_url ? undefined : "Cek progres"
              }
              onOpen={() => open(i)}
            />
          ))}
        </PhotoGrid>
      )}

      <PhotoViewer
        photos={viewable.map((i) => ({
          id: i.id,
          label: "Generate Bebas",
          url: i.output_image_url,
          thumb: i.output_thumb_url,
          message: `Gagal. ${i.error_message ?? "Coba generate lagi."}`,
        }))}
        id={item?.id ?? null}
        onMove={setOpenId}
        onClose={() => setOpenId(null)}
        caption={item?.prompt}
        footer={
          item && (
            <>
              <Button
                variant="highlight"
                className="flex-1"
                onClick={() => {
                  setOpenId(null);
                  onReusePrompt(item.prompt);
                }}
              >
                Pakai Deskripsi Ini
              </Button>
              {url && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => downloadImage(url, downloadName(item.id))}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Unduh
                  </Button>
                  <MoreMenu
                    items={[
                      {
                        label: "Jadikan foto referensi",
                        onSelect: () => {
                          setOpenId(null);
                          onReusePhoto(url);
                        },
                      },
                      {
                        label: "Buka ukuran asli",
                        onSelect: () => window.open(url, "_blank", "noopener,noreferrer"),
                      },
                    ]}
                  />
                </>
              )}
            </>
          )
        }
      />
    </section>
  );
}
