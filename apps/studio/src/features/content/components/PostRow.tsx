import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { useState } from "react";
import { type ContentPost, formatPostTime, type PostGroupKey } from "../hooks";
import { PostSheet } from "./PostSheet";
import { usePostActions } from "./usePostActions";

export function PostRow({ post, group }: { post: ContentPost; group: PostGroupKey }) {
  const [open, setOpen] = useState(false);
  const actions = usePostActions(post);
  const { instagram, published, main } = actions;
  const due = group === "today" || group === "late" || group === "failed";
  const error = instagram.state.status === "failed" ? instagram.state.error : post.error_message;

  let when = "Belum ada jadwal";
  if (published) when = post.published_at ? formatPostTime(post.published_at) : "Sudah diposting";
  else if (post.scheduled_at) when = formatPostTime(post.scheduled_at);

  return (
    <>
      <PhotoRow
        photo={post.image_urls[0]}
        badge={post.image_urls.length > 1 ? post.image_urls.length : undefined}
        title={post.product_kode}
        openLabel={`Buka konten ${post.product_kode}`}
        onOpen={() => setOpen(true)}
        action={
          <Button
            size="sm"
            variant={due && !published ? "primary" : "outline"}
            loading={main.busy}
            onClick={main.run}
          >
            {main.label}
          </Button>
        }
      >
        <RowMeta tone={group === "late" ? "warning" : "muted"}>{when}</RowMeta>
        {error && !published ? (
          <RowMeta tone="danger">{error}</RowMeta>
        ) : instagram.state.status === "processing" ? (
          <RowMeta tone="strong">Instagram memproses video. Jangan tutup halaman.</RowMeta>
        ) : (
          <span className="line-clamp-2 text-sm leading-snug text-aurum-text-muted">
            {post.caption}
          </span>
        )}
      </PhotoRow>
      {open && <PostSheet post={post} actions={actions} onClose={() => setOpen(false)} />}
    </>
  );
}
