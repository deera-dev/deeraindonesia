import { toast } from "@deera/shared/features/toast/hooks";
import { useTouchDevice } from "@deera/shared/hooks/useTouchDevice";
import { useState } from "react";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { canSharePhotos, sharePhotos } from "../../../shared/lib/share";
import {
  type ContentPost,
  captionForCopy,
  fromDatetimeLocalValue,
  useDeleteContentPost,
  useInstagramPublish,
  useInstagramStatus,
  useScheduleContentPost,
} from "../hooks";

/** Everything one post can do. The row keeps it, so a running post survives closing the sheet. */
export function usePostActions(post: ContentPost) {
  const schedule = useScheduleContentPost();
  const remove = useDeleteContentPost();
  const { connected } = useInstagramStatus();
  const instagram = useInstagramPublish(post.id);
  const touch = useTouchDevice();
  const [sharing, setSharing] = useState(false);
  const published = post.status === "published" || instagram.state.status === "published";
  const sending = instagram.publishing || instagram.state.status === "processing";

  async function copyCaption(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(captionForCopy(post));
      return true;
    } catch {
      return false;
    }
  }

  async function handleCopy() {
    if (await copyCaption()) toast.success("Caption disalin");
    else toast.error("Gagal menyalin. Salin manual dari teks captionnya.");
  }

  async function handleShare() {
    setSharing(true);
    const copied = await copyCaption();
    if (copied) toast.success("Caption udah disalin, tinggal tempel.");
    const result = await sharePhotos(post.image_urls, captionForCopy(post), post.product_kode);
    if (result === "failed") toast.error("Menu bagikan gagal dibuka. Coba sekali lagi.");
    setSharing(false);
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

  let main = { label: "Salin", run: handleCopy, busy: false };
  if (!published && connected) main = { label: "Posting", run: handlePublish, busy: sending };
  else if (!published && touch && canSharePhotos()) {
    main = { label: "Bagikan", run: handleShare, busy: sharing };
  }

  return { main, published, instagram, handleCopy, handleSchedule, handleDelete };
}

export type PostActions = ReturnType<typeof usePostActions>;
