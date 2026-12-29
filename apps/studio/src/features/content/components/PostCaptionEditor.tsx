import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Label, Textarea } from "../../../shared/components/ui/Field";
import {
  type ContentPost,
  parseHashtags,
  useGenerateCaption,
  useUpdateContentPost,
} from "../hooks";

export function PostCaptionEditor({
  post,
  onDirty,
}: {
  post: ContentPost;
  onDirty: (dirty: boolean) => void;
}) {
  const saved = post.hashtags.join(" ");
  const [caption, setCaption] = useState(post.caption);
  const [hashtags, setHashtags] = useState(saved);
  const { save, saving } = useUpdateContentPost();
  const { generate, generating } = useGenerateCaption();
  const dirty = caption !== post.caption || parseHashtags(hashtags).join(" ") !== saved;

  useEffect(() => onDirty(dirty), [dirty, onDirty]);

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
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan perubahan");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={`caption-${post.id}`} className="mb-0">
          Caption
        </Label>
        <Button
          size="sm"
          variant="ghost"
          loading={generating}
          disabled={saving}
          onClick={handleGenerate}
        >
          {!generating && <Sparkles className="h-4 w-4" aria-hidden="true" />}
          Buat dengan AI
        </Button>
      </div>
      <Textarea
        id={`caption-${post.id}`}
        rows={7}
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        className="bg-aurum-surface-raised"
      />
      <Label htmlFor={`hashtags-${post.id}`} className="mb-0">
        Hashtag, pisahkan dengan spasi
      </Label>
      <Textarea
        id={`hashtags-${post.id}`}
        rows={2}
        value={hashtags}
        onChange={(e) => setHashtags(e.target.value)}
        className="bg-aurum-surface-raised"
      />
      {dirty && (
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={saving || generating}
            onClick={() => {
              setCaption(post.caption);
              setHashtags(saved);
            }}
          >
            Batal
          </Button>
          <Button className="flex-1" loading={saving} disabled={generating} onClick={handleSave}>
            Simpan Perubahan
          </Button>
        </div>
      )}
    </div>
  );
}
