import { toast } from "@deera/shared/features/toast/hooks";
import { ImagePlus, Sparkles } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "../../../shared/components/ui/Button";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import { FieldHint, Label, Select, Textarea } from "../../../shared/components/ui/Field";
import {
  allowsManyPhotos,
  CONTENT_TYPE_LABELS,
  type ContentType,
  DEFAULT_NEW_THEME,
  type PhotoOption,
  type ProductOption,
  parseHashtags,
  photoOptionsForProduct,
  photosForContentType,
  posterColors,
  THEME_LABELS,
  togglePhotoUrl,
  useCreateContentPost,
  useGenerateCaption,
} from "../hooks";
import { PhotoPicker } from "./PhotoPicker";
import { PosterPanel } from "./PosterPanel";
import { ProductPicker } from "./ProductPicker";
import { VideoPanel } from "./VideoPanel";

export function NewPostPanel({ onClose }: { onClose: () => void }) {
  const [product, setProduct] = useState<ProductOption | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [contentType, setContentType] = useState<ContentType>("feed_single");
  const [theme, setTheme] = useState(DEFAULT_NEW_THEME);
  const [notes, setNotes] = useState("");
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [posters, setPosters] = useState<PhotoOption[]>([]);
  const [posterOpen, setPosterOpen] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const handleVideo = useCallback((url: string | null) => setVideoUrl(url), []);
  const { generate, generating } = useGenerateCaption();
  const { create, creating } = useCreateContentPost();

  function selectProduct(p: ProductOption) {
    setProduct(p);
    setPhotos(p.image ? [p.image] : []);
    setPosters([]);
    setPosterOpen(false);
    setCaption("");
    setHashtags("");
  }

  function changeContentType(value: ContentType) {
    setContentType(value);
    setPhotos((prev) => photosForContentType(prev, value));
  }

  function applyPoster(url: string) {
    setPosters((prev) => [{ label: `Poster ${prev.length + 1}`, url }, ...prev]);
    setPhotos((prev) => togglePhotoUrl(prev, url, contentType));
    setPosterOpen(false);
    toast.success("Poster dipakai sebagai foto konten.");
  }

  async function handleGenerate() {
    if (!product) return;
    try {
      const result = await generate({
        productKode: product.kode,
        theme,
        contentType,
        extraNotes: notes,
      });
      setCaption(result.caption);
      setHashtags(result.hashtags.join(" "));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat caption AI");
    }
  }

  async function handleSave() {
    if (!product) return;
    try {
      await create({
        productKode: product.kode,
        imageUrls: photos,
        contentType,
        theme,
        caption,
        hashtags: parseHashtags(hashtags),
        extraNotes: notes,
        videoUrl: contentType === "reel" ? (videoUrl ?? undefined) : undefined,
      });
      toast.success("Draft konten tersimpan");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan draft");
    }
  }

  const busy = generating || creating;

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Buat Konten Baru</CardTitle>
      </CardHeader>
      <CardBody className="flex flex-col gap-4">
        <ProductPicker selected={product} onSelect={selectProduct} />
        {product && (
          <>
            <PhotoPicker
              options={[...posters, ...photoOptionsForProduct(product)]}
              selected={photos}
              multiple={allowsManyPhotos(contentType)}
              onToggle={(url) => setPhotos((prev) => togglePhotoUrl(prev, url, contentType))}
            />
            {posterOpen && photos[0] ? (
              <PosterPanel
                photoUrl={photos[0]}
                productKode={product.kode}
                colors={posterColors(product)}
                theme={theme}
                notes={notes}
                onUse={applyPoster}
                onClose={() => setPosterOpen(false)}
              />
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                disabled={photos.length === 0}
                onClick={() => setPosterOpen(true)}
              >
                <ImagePlus className="h-4 w-4" />
                Buat Poster dari Foto
              </Button>
            )}
            <div className="flex flex-wrap gap-3">
              <div className="min-w-40 flex-1">
                <Label htmlFor="new-post-type">Format</Label>
                <Select
                  id="new-post-type"
                  value={contentType}
                  onChange={(e) => changeContentType(e.target.value as ContentType)}
                >
                  {Object.entries(CONTENT_TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="min-w-40 flex-1">
                <Label htmlFor="new-post-theme">Tema</Label>
                <Select
                  id="new-post-theme"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                >
                  {Object.entries(THEME_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            {contentType === "reel" && <VideoPanel photos={photos} onVideo={handleVideo} />}
            <div>
              <Label htmlFor="new-post-notes">Catatan tambahan (opsional)</Label>
              <Textarea
                id="new-post-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder='Info nyata yang boleh dipakai AI, mis. "promo 15% sampai 31 Desember"'
              />
              <FieldHint>
                AI tidak akan mengarang diskon atau klaim di luar yang kamu tulis.
              </FieldHint>
            </div>
            <Button
              type="button"
              variant="outline"
              loading={generating}
              disabled={creating || photos.length === 0}
              onClick={handleGenerate}
            >
              {!generating && <Sparkles className="h-4 w-4" />}
              {caption ? "Buat Ulang Caption" : "Buat Caption dengan AI"}
            </Button>
            <div>
              <Label htmlFor="new-post-caption">Caption</Label>
              <Textarea
                id="new-post-caption"
                rows={6}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Tulis sendiri, atau tekan tombol AI di atas."
              />
            </div>
            <div>
              <Label htmlFor="new-post-hashtags">Hashtag (pisahkan dengan spasi)</Label>
              <Textarea
                id="new-post-hashtags"
                rows={2}
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
              />
            </div>
          </>
        )}
        <div className="flex gap-2">
          {product && (
            <Button
              type="button"
              loading={creating}
              disabled={
                busy ||
                !caption.trim() ||
                photos.length === 0 ||
                (contentType === "reel" && !videoUrl)
              }
              onClick={handleSave}
            >
              Simpan sebagai Draft
            </Button>
          )}
          <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
            Batal
          </Button>
        </div>
        {product && contentType === "reel" && !videoUrl && (
          <p className="text-xs text-text-faint">Buat video dulu sebelum menyimpan Reel.</p>
        )}
      </CardBody>
    </Card>
  );
}
