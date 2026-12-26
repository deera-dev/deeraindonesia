import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { ChevronDown, Sparkles } from "lucide-react";
import { useCallback, useState } from "react";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import { FieldHint, Label, Select, Textarea } from "../../../shared/components/ui/Field";
import {
  allowsManyPhotos,
  CONTENT_TYPE_LABELS,
  type ContentType,
  DEFAULT_NEW_THEME,
  newPostMissing,
  type PhotoOption,
  type ProductOption,
  parseHashtags,
  photoOptionsForProduct,
  photosForContentType,
  replacePhotoUrl,
  THEME_LABELS,
  togglePhotoUrl,
  useCreateContentPost,
  useGenerateCaption,
} from "../hooks";
import { PhotoPicker } from "./PhotoPicker";
import { PhotoTools } from "./PhotoTools";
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
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const handleVideo = useCallback((url: string | null) => setVideoUrl(url), []);
  const { generate, generating } = useGenerateCaption();
  const { create, creating } = useCreateContentPost();

  function selectProduct(p: ProductOption) {
    setProduct(p);
    setPhotos(p.image ? [p.image] : []);
    setPosters([]);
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
    toast.success("Poster dipakai sebagai foto konten.");
  }

  function applyCombo(url: string) {
    setPosters((prev) => [{ label: `Foto Gabungan ${prev.length + 1}`, url }, ...prev]);
    setPhotos((prev) => (prev.includes(url) ? prev : togglePhotoUrl(prev, url, contentType)));
    toast.success("Foto gabungan dipakai sebagai foto konten.");
  }

  function applyMarketing(sourceUrl: string, url: string) {
    setPosters((prev) => [{ label: `Foto Marketing ${prev.length + 1}`, url }, ...prev]);
    setPhotos((prev) => replacePhotoUrl(prev, sourceUrl, url));
    toast.success("Foto marketing menggantikan foto aslinya.");
  }

  async function makeCaption(): Promise<{ caption: string; hashtags: string } | null> {
    if (!product) return null;
    try {
      const result = await generate({
        productKode: product.kode,
        theme,
        contentType,
        extraNotes: notes,
      });
      const next = { caption: result.caption, hashtags: result.hashtags.join(" ") };
      setCaption(next.caption);
      setHashtags(next.hashtags);
      return next;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat caption AI");
      return null;
    }
  }

  async function handleSave() {
    if (!product) return;
    const text = caption.trim() ? { caption, hashtags } : await makeCaption();
    if (!text) return;
    try {
      await create({
        productKode: product.kode,
        imageUrls: photos,
        contentType,
        theme,
        caption: text.caption,
        hashtags: parseHashtags(text.hashtags),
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
  const missing = newPostMissing({
    hasProduct: product !== null,
    photoCount: photos.length,
    contentType,
    hasVideo: videoUrl !== null,
  });

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Buat Konten Baru</CardTitle>
      </CardHeader>
      <CardBody className="flex flex-col gap-4">
        <ProductPicker selected={product} onSelect={selectProduct} />
        {product && (
          <>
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
            <PhotoPicker
              options={[...posters, ...photoOptionsForProduct(product)]}
              selected={photos}
              multiple={allowsManyPhotos(contentType)}
              onToggle={(url) => setPhotos((prev) => togglePhotoUrl(prev, url, contentType))}
            />
            <PhotoTools
              product={product}
              photos={photos}
              theme={theme}
              notes={notes}
              onPoster={applyPoster}
              onMarketing={applyMarketing}
              onCombo={applyCombo}
            />
            {contentType === "reel" && <VideoPanel photos={photos} onVideo={handleVideo} />}
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm text-aurum-text-muted hover:text-aurum-text">
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                Caption & catatan
                {caption.trim() ? "" : " (otomatis saat simpan)"}
              </summary>
              <div className="mt-3 flex flex-col gap-4">
                <div>
                  <Label htmlFor="new-post-notes">Catatan untuk AI (opsional)</Label>
                  <Textarea
                    id="new-post-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder='mis. "promo 15% sampai 31 Desember"'
                  />
                  <FieldHint>AI tidak mengarang diskon atau klaim lain.</FieldHint>
                </div>
                <Button
                  variant="outline"
                  loading={generating}
                  disabled={creating || photos.length === 0}
                  onClick={makeCaption}
                >
                  {!generating && <Sparkles className="h-4 w-4" aria-hidden="true" />}
                  {caption ? "Buat Ulang Caption" : "Buat Caption dengan AI"}
                </Button>
                <div>
                  <Label htmlFor="new-post-caption">Caption</Label>
                  <Textarea
                    id="new-post-caption"
                    rows={6}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="new-post-hashtags">Hashtag</Label>
                  <Textarea
                    id="new-post-hashtags"
                    rows={2}
                    value={hashtags}
                    onChange={(e) => setHashtags(e.target.value)}
                  />
                </div>
              </div>
            </details>
          </>
        )}

        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <div className="flex min-w-0 items-center gap-3">
            {missing.length > 0 && (
              <span className="text-sm text-aurum-danger">Belum: {missing.join(", ")}</span>
            )}
            <Button loading={busy} disabled={busy || missing.length > 0} onClick={handleSave}>
              {caption.trim() ? "Simpan Draft" : "Buat Caption & Simpan"}
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
