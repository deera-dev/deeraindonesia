import { Button, PhotoRow, PhotoThumb, RowMeta } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import { downloadImage } from "../../../shared/lib/download";
import { type ContentPost, formatPostTime, type PostGroupKey } from "../hooks";
import { PostSheet } from "./PostSheet";
import { usePostActions } from "./usePostActions";

/** A card on a phone, a line that lines up with the others on a laptop. */
export function PostRow({ post, group }: { post: ContentPost; group: PostGroupKey }) {
  const wide = useWideScreen(TABLE_WIDTH);
  const [open, setOpen] = useState(false);
  const actions = usePostActions(post);
  const { instagram, published, main, handleCopy } = actions;
  const due = group === "today" || group === "late" || group === "failed";
  const error = instagram.state.status === "failed" ? instagram.state.error : post.error_message;

  let when = "Belum ada jadwal";
  if (published) when = post.published_at ? formatPostTime(post.published_at) : "Sudah diposting";
  else if (post.scheduled_at) when = formatPostTime(post.scheduled_at);

  const badge = post.image_urls.length > 1 ? post.image_urls.length : undefined;
  const openLabel = `Buka konten ${post.product_kode}`;
  const button = (
    <Button
      size="sm"
      variant={due && !published ? "primary" : "outline"}
      loading={main.busy}
      onClick={main.run}
    >
      {main.label}
    </Button>
  );
  const photo = post.image_urls[0];
  const more = (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        {published ? "Lihat" : "Ubah"}
      </Button>
      {main.run !== handleCopy && (
        <Button size="sm" variant="outline" onClick={handleCopy}>
          Salin
        </Button>
      )}
      {photo && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => downloadImage(photo, `${post.product_kode}-1.jpg`.toLowerCase())}
        >
          Unduh
        </Button>
      )}
    </>
  );
  const whenText = <RowMeta tone={group === "late" ? "warning" : "muted"}>{when}</RowMeta>;
  const news =
    error && !published ? (
      <RowMeta tone="danger">{error}</RowMeta>
    ) : instagram.state.status === "processing" ? (
      <RowMeta tone="strong">Instagram memproses video. Jangan tutup halaman.</RowMeta>
    ) : (
      <span className="line-clamp-2 text-sm leading-snug text-aurum-text-muted">
        {post.caption}
      </span>
    );

  return (
    <>
      {wide ? (
        <div
          onClick={() => setOpen(true)}
          className="grid min-h-[60px] cursor-pointer grid-cols-[34px_minmax(84px,130px)_minmax(110px,190px)_minmax(0,1fr)_auto] items-center gap-4 border-t border-aurum-border px-4 py-2 hover:bg-aurum-surface-raised/70"
        >
          <PhotoThumb photo={photo} badge={badge} tiny />
          <button
            type="button"
            aria-label={openLabel}
            onClick={(e) => {
              e.stopPropagation();
              setOpen(true);
            }}
            className="min-w-0 break-words text-left text-[15px] font-extrabold tabular-nums text-aurum-text"
          >
            {post.product_kode}
          </button>
          {whenText}
          <div className="min-w-0">{news}</div>
          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
            {more}
            {button}
          </div>
        </div>
      ) : (
        <PhotoRow
          photo={photo}
          badge={badge}
          title={post.product_kode}
          openLabel={openLabel}
          onOpen={() => setOpen(true)}
          action={button}
          footer={<div className="mt-2 flex gap-2 pl-16">{more}</div>}
        >
          {whenText}
          {news}
        </PhotoRow>
      )}
      {open && <PostSheet post={post} actions={actions} onClose={() => setOpen(false)} />}
    </>
  );
}
