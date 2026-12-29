import { Button, Modal } from "@deera/shared/components/aurum";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Download } from "lucide-react";
import { useState } from "react";
import { MoreMenu } from "../../../shared/components/MoreMenu";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { Input, Label } from "../../../shared/components/ui/Field";
import { downloadImage } from "../../../shared/lib/download";
import {
  CONTENT_TYPE_LABELS,
  type ContentPost,
  formatDateTime,
  STATUS_LABELS,
  themeLabel,
  toDatetimeLocalValue,
} from "../hooks";
import { PostCaptionEditor } from "./PostCaptionEditor";
import { PostPhoto } from "./PostPhoto";
import type { PostActions } from "./usePostActions";

export function PostSheet({
  post,
  actions,
  onClose,
}: {
  post: ContentPost;
  actions: PostActions;
  onClose: () => void;
}) {
  const [shown, setShown] = useState(0);
  const [dirty, setDirty] = useState(false);
  const { main, published, handleCopy } = actions;
  const url = post.image_urls[shown] ?? post.image_urls[0];
  const kode = post.product_kode;

  async function close() {
    if (dirty) {
      const ok = await confirmDialog({
        title: "Buang perubahan caption?",
        description: "Caption yang kamu ubah belum disimpan.",
        confirmLabel: "Buang",
        danger: true,
      });
      if (!ok) return;
    }
    onClose();
  }

  return (
    <Modal
      open
      size="wide"
      compact
      closeOnBack
      title={kode}
      subtitle={[STATUS_LABELS[post.status], CONTENT_TYPE_LABELS[post.content_type]].join(", ")}
      onClose={close}
      footer={
        <>
          <Button
            variant="highlight"
            className="flex-1"
            loading={main.busy}
            disabled={dirty}
            onClick={main.run}
          >
            {dirty ? "Simpan caption dulu" : main.label}
          </Button>
          {main.run !== handleCopy && (
            <Button variant="outline" disabled={dirty} onClick={handleCopy}>
              Salin
            </Button>
          )}
          {!published && (
            <MoreMenu
              label={`Aksi lain ${kode}`}
              title={kode}
              items={[{ label: "Hapus", onSelect: actions.handleDelete, danger: true }]}
            />
          )}
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <PostPhoto url={url} alt={`Foto ${kode}`} />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {post.image_urls.length > 1 &&
              post.image_urls.map((u, i) => (
                <button
                  key={u}
                  type="button"
                  aria-label={`Lihat foto ${i + 1}`}
                  aria-pressed={i === shown}
                  onClick={() => setShown(i)}
                  className={`h-16 w-12 overflow-hidden rounded-xl ${i === shown ? "ring-2 ring-aurum-accent" : ""}`}
                >
                  <img
                    src={cldUrl(u, { width: 120 })}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            {url && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => downloadImage(url, `${kode}-${shown + 1}.jpg`.toLowerCase())}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Unduh foto
              </Button>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {published ? (
            <div>
              {post.published_at && (
                <p className="mb-2 text-sm font-semibold text-aurum-text-muted">
                  Diposting {formatDateTime(post.published_at)}
                </p>
              )}
              <p className="whitespace-pre-line text-base text-aurum-text">{post.caption}</p>
              <p className="mt-2 text-sm text-aurum-text-muted">{post.hashtags.join(" ")}</p>
            </div>
          ) : (
            <>
              <div>
                <Label htmlFor={`schedule-${post.id}`}>Jadwal posting</Label>
                <Input
                  id={`schedule-${post.id}`}
                  type="datetime-local"
                  value={toDatetimeLocalValue(post.scheduled_at)}
                  onChange={(e) => actions.handleSchedule(e.target.value)}
                  className="bg-aurum-surface-raised"
                />
              </div>
              <PostCaptionEditor post={post} onDirty={setDirty} />
            </>
          )}
          {post.theme && (
            <p className="text-sm text-aurum-text-muted">Tema {themeLabel(post.theme)}</p>
          )}
        </div>
      </div>
    </Modal>
  );
}
