import { Badge, Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Copy, Loader2, Pencil, Send } from "lucide-react";
import { useState } from "react";
import { MoreMenu } from "../../../shared/components/MoreMenu";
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
  useInstagramPublish,
  useInstagramStatus,
  useScheduleContentPost,
} from "../hooks";
import { PostCardEditor } from "./PostCardEditor";

export function PostCard({ post }: { post: ContentPost }) {
  const [editing, setEditing] = useState(false);
  const schedule = useScheduleContentPost();
  const remove = useDeleteContentPost();
  const { connected } = useInstagramStatus();
  const instagram = useInstagramPublish(post.id);
  const published = post.status === "published" || instagram.state.status === "published";
  const sending = instagram.publishing || instagram.state.status === "processing";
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

  async function handlePublish() {
    const ok = await confirmDialog({
      title: "Posting ke Instagram sekarang?",
      description:
        "Postingan langsung tampil di akun Instagram Deera dan tidak bisa dibatalkan dari Studio.",
      confirmLabel: "Ya, posting",
    });
    if (ok) await instagram.publish();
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
    <div className="flex flex-col gap-3 rounded-lg border border-aurum-border bg-aurum-surface-raised p-3 sm:flex-row">
      <div className="flex shrink-0 gap-1.5">
        {post.image_urls.slice(0, 3).map((url) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer" title="Buka foto">
            <img
              src={cldUrl(url, { width: 160 })}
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
          <span className="text-sm font-medium text-aurum-text">{post.product_kode}</span>
          <Badge status={STATUS_TONE[post.status]}>{STATUS_LABELS[post.status]}</Badge>
          {theme && <span className="text-xs text-aurum-text-muted">{theme}</span>}
          <span className="text-xs text-aurum-text-muted">
            {CONTENT_TYPE_LABELS[post.content_type]}
          </span>
        </div>

        {editing ? (
          <PostCardEditor post={post} onDone={() => setEditing(false)} />
        ) : (
          <>
            <p className="mt-1.5 whitespace-pre-line text-sm text-aurum-text-muted">
              {post.caption}
            </p>
            {post.hashtags.length > 0 && (
              <p className="mt-1 text-xs text-aurum-accent-hover">{post.hashtags.join(" ")}</p>
            )}
          </>
        )}

        {instagram.state.status === "failed" ? (
          <p className="mt-1.5 text-xs text-aurum-danger">{instagram.state.error}</p>
        ) : (
          post.error_message && (
            <p className="mt-1.5 text-xs text-aurum-danger">{post.error_message}</p>
          )
        )}
        {instagram.state.status === "processing" && (
          <p className="mt-1.5 flex items-center gap-2 text-xs text-aurum-text-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Instagram sedang memproses video Reel. Biarkan halaman ini terbuka.
          </p>
        )}

        {!editing && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {!published && (
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Ubah
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleCopy}>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Salin Caption
            </Button>
            {connected && !published && (
              <Button size="sm" loading={sending} onClick={handlePublish}>
                {!sending && <Send className="h-4 w-4" aria-hidden="true" />}
                Posting ke Instagram
              </Button>
            )}
            {!published && (
              <MoreMenu
                label={`Aksi lain ${post.product_kode}`}
                items={[{ label: "Hapus", onSelect: handleDelete, danger: true }]}
              />
            )}
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-2">
          {published ? (
            post.published_at && (
              <span className="text-xs text-aurum-text-muted">
                Diposting {formatDateTime(post.published_at)}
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
    </div>
  );
}
