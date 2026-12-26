import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Sparkles } from "lucide-react";
import { useCallback, useState } from "react";
import { Steps } from "../../../shared/components/Steps";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import { FieldHint, Label, Select, Textarea } from "../../../shared/components/ui/Field";
import {
  allowsManyPhotos,
  CONTENT_TYPE_LABELS,
  type ContentType,
  DEFAULT_NEW_THEME,
  NEW_POST_STEPS,
  newPostProblems,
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

const LAST_STEP = NEW_POST_STEPS.length - 1;

export function NewPostPanel({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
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
  const problems = newPostProblems(
    {
      hasProduct: product !== null,
      photoCount: photos.length,
      contentType,
      hasVideo: videoUrl !== null,
      caption,
    },
    step,
  );

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Buat Konten Baru</CardTitle>
      </CardHeader>
      <CardBody className="flex flex-col gap-4">
        <Steps steps={NEW_POST_STEPS} current={step} label="Langkah buat konten" />
        <div hidden={step !== 0}>
          <ProductPicker selected={product} onSelect={selectProduct} />
        </div>
        {product && (
          <>
            <div hidden={step !== 1} className="flex flex-wrap gap-3">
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
            <div hidden={step !== 2} className="flex flex-col gap-4">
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
            </div>
            <div hidden={step !== 3} className="flex flex-col gap-4">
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
                variant="outline"
                loading={generating}
                disabled={creating || photos.length === 0}
                onClick={handleGenerate}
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
            </div>
          </>
        )}

        {problems.length > 0 && (
          <ul className="flex flex-col gap-1 text-sm text-aurum-danger">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="outline" disabled={busy} onClick={() => setStep((s) => s - 1)}>
                Kembali
              </Button>
            )}
            <Button variant="ghost" disabled={busy} onClick={onClose}>
              Batal
            </Button>
          </div>
          {step < LAST_STEP ? (
            <Button disabled={problems.length > 0} onClick={() => setStep((s) => s + 1)}>
              Lanjut
            </Button>
          ) : (
            <Button loading={creating} disabled={busy || problems.length > 0} onClick={handleSave}>
              Simpan sebagai Draft
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
