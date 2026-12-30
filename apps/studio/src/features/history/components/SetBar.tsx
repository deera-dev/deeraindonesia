import { Button, StickyActions } from "@deera/shared/components/aurum";
import { useNavigate } from "@tanstack/react-router";
import { collagePhotos, formatShortDate, type GenerationSet, publishPlan } from "../hooks";

/** The one next step of a set, always at the bottom of the screen. */
export function SetBar({
  set,
  publishing,
  onPublish,
  aside,
}: {
  set: GenerationSet;
  publishing: boolean;
  onPublish: () => void;
  /** Stands beside the photos on a laptop, so it needs no place at the bottom of the screen. */
  aside?: boolean;
}) {
  const navigate = useNavigate();
  const kode = set.product_kode;
  if (!kode) return null;

  const empty = set.ai_generations.length === 0;
  const ready = collagePhotos(set.ai_generations).length;
  const search = { produk: kode };

  let summary = "Belum bisa dipasang";
  if (empty) summary = "Belum ada foto";
  else if (publishing) summary = "Lagi dipasang...";
  else if (set.published_at) summary = `Terpasang ${formatShortDate(set.published_at)}`;
  else if (publishPlan(set).ok) summary = "Belum dipasang";

  return (
    <StickyActions
      className={
        aside ? "rounded-[22px] !border-t-0" : "-mx-4 mt-4 sm:-mx-6 lg:mx-0 lg:rounded-t-[22px]"
      }
      summary={summary}
      total={empty ? kode : `${ready} foto siap`}
    >
      {empty ? (
        <Button variant="highlight" onClick={() => navigate({ to: "/generate", search })}>
          Isi Foto
        </Button>
      ) : set.published_at ? (
        <Button variant="highlight" onClick={() => navigate({ to: "/content", search })}>
          Buat Konten
        </Button>
      ) : (
        <Button variant="highlight" loading={publishing} onClick={onPublish}>
          Pasang di Katalog
        </Button>
      )}
    </StickyActions>
  );
}
