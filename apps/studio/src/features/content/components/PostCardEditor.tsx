import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/ui/Button";
import { Label, Textarea } from "../../../shared/components/ui/Field";
import {
  type ContentPost,
  parseHashtags,
  useGenerateCaption,
  useUpdateContentPost,
} from "../hooks";

export function PostCardEditor({ post, onDone }: { post: ContentPost; onDone: () => void }) {
  const [caption, setCaption] = useState(post.caption);
  const [hashtags, setHashtags] = useState(post.hashtags.join(" "));
  const { save, saving } = useUpdateContentPost();
  const { generate, generating } = useGenerateCaption();

  async function handleGenerate() {
    try {
      const result = await generate({
        productKode: post.product_kode,
        theme: post.theme,
        contentType: post.content_type,
      });
      setCaption(result.caption);
      setHashtags(result.hashtags.join(" "));
      toast.success("Caption baru sudah diisi. Cek dulu, lalu simpan.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat caption AI");
    }
  }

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
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={`caption-${post.id}`}>Caption</Label>
        <Button
          type="button"
          size="sm"
          variant="outline"
          loading={generating}
          disabled={saving}
          onClick={handleGenerate}
        >
          {!generating && <Sparkles className="h-3.5 w-3.5" />}
          Buat dengan AI
        </Button>
      </div>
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
        <Button type="button" size="sm" loading={saving} disabled={generating} onClick={handleSave}>
          Simpan Perubahan
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={saving || generating}
          onClick={onDone}
        >
          Batal
        </Button>
      </div>
    </div>
  );
}
