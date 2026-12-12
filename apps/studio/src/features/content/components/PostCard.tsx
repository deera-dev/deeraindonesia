import { toast } from "@deera/shared/features/toast/hooks";
import { Copy, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../../shared/components/ui/Badge";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { Input } from "../../../shared/components/ui/Field";
import {
  CONTENT_TYPE_LABELS,
  type ContentPost,
  captionForCopy,
  formatDateTime,
  fromDatetimeLocalValue,
  STATUS_LABELS,
  STATUS_TONE,
  themeLabel,
  toDatetimeLocalValue,
  useDeleteContentPost,
  useScheduleContentPost,
} from "../hooks";
import { PostCardEditor } from "./PostCardEditor";

const iconBtn =
  "flex h-8 w-8 items-center justify-center rounded-md text-text-faint hover:bg-surface hover:text-gold";

export function PostCard({ post }: { post: ContentPost }) {
  const [editing, setEditing] = useState(false);
  const schedule = useScheduleContentPost();
  const remove = useDeleteContentPost();
  const published = post.status === "published";
  const theme = themeLabel(post.theme);

  async function handleSchedule(value: string) {
    try {
      await schedule({ id: post.id, scheduledAt: fromDatetimeLocalValue(value) });
      toast.success(value ? "Jadwal disimpan" : "Jadwal dihapus, kembali ke draft");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengatur jadwal");
    }
  }

  async function handleDelete() {
    const ok = await confirmDialog({
      title: "Hapus konten ini?",
      description: `Konten untuk "${post.product_kode}" akan dihapus permanen.`,
      confirmLabel: "Ya, hapus",
      danger: true,
    });
    if (!ok) return;
    try {
      await remove(post.id);
      toast.success("Konten dihapus");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus konten");
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(captionForCopy(post));
      toast.success("Caption disalin");
    } catch {
      toast.error("Gagal menyalin. Salin manual dari teks di kartu.");
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface-2 p-3 sm:flex-row">
      <div className="flex shrink-0 gap-1.5">
        {post.image_urls.slice(0, 3).map((url) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer" title="Buka foto">
            <img
              src={url}
              alt={`Foto ${post.product_kode}`}
              loading="lazy"
              decoding="async"
              className="h-16 w-16 rounded-md object-cover sm:h-20 sm:w-20"
            />
          </a>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-text">{post.product_kode}</span>
          <Badge tone={STATUS_TONE[post.status]}>{STATUS_LABELS[post.status]}</Badge>
          {theme && <span className="text-xs text-text-faint">{theme}</span>}
          <span className="text-xs text-text-faint">{CONTENT_TYPE_LABELS[post.content_type]}</span>
        </div>

        {editing ? (
          <PostCardEditor post={post} onDone={() => setEditing(false)} />
        ) : (
          <>
            <p className="mt-1.5 whitespace-pre-line text-sm text-text-muted">{post.caption}</p>
            {post.hashtags.length > 0 && (
              <p className="mt-1 text-xs text-gold-soft">{post.hashtags.join(" ")}</p>
            )}
          </>
        )}

        {post.error_message && <p className="mt-1.5 text-xs text-danger">{post.error_message}</p>}

        <div className="mt-2 flex flex-wrap items-center gap-2">
          {published ? (
            post.published_at && (
              <span className="text-xs text-text-faint">
                Diterbitkan {formatDateTime(post.published_at)}
              </span>
            )
          ) : (
            <Input
              type="datetime-local"
              aria-label={`Jadwal posting ${post.product_kode}`}
              value={toDatetimeLocalValue(post.scheduled_at)}
              onChange={(e) => handleSchedule(e.target.value)}
              className="!w-auto text-xs"
            />
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-row gap-1.5 sm:flex-col">
        {!published && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={iconBtn}
            title="Edit caption"
          >
            <Pencil className="h-4 w-4" />
          </button>
        )}
        <button type="button" onClick={handleCopy} className={iconBtn} title="Salin caption">
          <Copy className="h-4 w-4" />
        </button>
        {!published && (
          <button
            type="button"
            onClick={handleDelete}
            className={`${iconBtn} hover:text-danger`}
            title="Hapus"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
