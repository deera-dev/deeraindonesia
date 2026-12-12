import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { Button } from "../../../shared/components/ui/Button";
import { Label, Textarea } from "../../../shared/components/ui/Field";
import { type ContentPost, parseHashtags, useUpdateContentPost } from "../hooks";

export function PostCardEditor({ post, onDone }: { post: ContentPost; onDone: () => void }) {
  const [caption, setCaption] = useState(post.caption);
  const [hashtags, setHashtags] = useState(post.hashtags.join(" "));
  const { save, saving } = useUpdateContentPost();

  async function handleSave() {
    try {
      await save({ id: post.id, caption, hashtags: parseHashtags(hashtags) });
      toast.success("Perubahan tersimpan");
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan perubahan");
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-2">
      <Label htmlFor={`caption-${post.id}`}>Caption</Label>
      <Textarea
        id={`caption-${post.id}`}
        rows={4}
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
      />
      <Label htmlFor={`hashtags-${post.id}`}>Hashtag (pisahkan dengan spasi)</Label>
      <Textarea
        id={`hashtags-${post.id}`}
        rows={2}
        value={hashtags}
        onChange={(e) => setHashtags(e.target.value)}
      />
      <div className="flex gap-2">
        <Button type="button" size="sm" loading={saving} onClick={handleSave}>
          Simpan Perubahan
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={onDone}>
          Batal
        </Button>
      </div>
    </div>
  );
}
