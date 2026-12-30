import { Button, ChoiceChips, PhotoRow } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  allowsManyPhotos,
  CONTENT_TYPE_LABELS,
  type ContentType,
  DEFAULT_NEW_THEME,
  groupKodesOf,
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
  useProductByKode,
} from "../hooks";
import { CaptionFields } from "./CaptionFields";
import { NewPostBar } from "./NewPostBar";
import { PhotoPicker } from "./PhotoPicker";
import { PhotoTools } from "./PhotoTools";
import { PostPhoto } from "./PostPhoto";
import { ProductPicker } from "./ProductPicker";
import { VideoPanel } from "./VideoPanel";

const TYPE_OPTIONS = (Object.keys(CONTENT_TYPE_LABELS) as ContentType[]).map((value) => ({
  value,
  label: CONTENT_TYPE_LABELS[value],
}));
const THEME_OPTIONS = Object.entries(THEME_LABELS).map(([value, label]) => ({ value, label }));

export function NewPostPanel({
  productKode = null,
  onClose,
}: {
  /** Product to start with, from the result page. */
  productKode?: string | null;
  onClose: () => void;
}) {
  const [product, setProduct] = useState<ProductOption | null>(null);
  const [changing, setChanging] = useState(false);
  const { product: linked } = useProductByKode(productKode);
  const [photos, setPhotos] = useState<string[]>([]);
  const [contentType, setContentType] = useState<ContentType>("feed_single");
  const [theme, setTheme] = useState(DEFAULT_NEW_THEME);
  const [notes, setNotes] = useState("");
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [posters, setPosters] = useState<PhotoOption[]>([]);
  const [groups, setGroups] = useState<Record<string, string[]>>({});
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const captionRef = useRef<HTMLTextAreaElement>(null);
  const handleVideo = useCallback((url: string | null) => setVideoUrl(url), []);
  const { generate, generating } = useGenerateCaption();
  const { create, creating } = useCreateContentPost();

  // biome-ignore lint/correctness/useExhaustiveDependencies: only the first match may fill the form
  useEffect(() => {
    if (linked && !product) selectProduct(linked);
  }, [linked]);

  function selectProduct(p: ProductOption) {
    setChanging(false);
    if (p.kode === product?.kode) return;
    setProduct(p);
    setPhotos(p.image ? [p.image] : []);
    setPosters([]);
    setVideoUrl(null);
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

  function applyCombo(url: string, otherKodes: string[]) {
    setGroups((prev) => ({ ...prev, [url]: otherKodes }));
    setPosters((prev) => [{ label: `Foto Gabungan ${prev.length + 1}`, url }, ...prev]);
    setPhotos((prev) => (prev.includes(url) ? prev : togglePhotoUrl(prev, url, contentType)));
    toast.success("Foto gabungan dipakai sebagai foto konten.");
  }

  function applyMarketing(sourceUrl: string, url: string) {
    setPosters((prev) => [{ label: `Foto Marketing ${prev.length + 1}`, url }, ...prev]);
    setPhotos((prev) => replacePhotoUrl(prev, sourceUrl, url));
    toast.success("Foto marketing menggantikan foto aslinya.");
  }

  async function makeCaption() {
    if (!product) return;
    try {
      const result = await generate({
        productKode: product.kode,
        theme,
        contentType,
        extraNotes: notes,
        additionalProductKodes: groupKodesOf(photos, groups),
      });
      setCaption(result.caption);
      setHashtags(result.hashtags.join(" "));
      captionRef.current?.scrollIntoView?.({ block: "center", behavior: "smooth" });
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
  const missing = newPostMissing({
    hasProduct: product !== null,
    photoCount: photos.length,
    contentType,
    hasVideo: videoUrl !== null,
  });

  return (
    <section aria-label="Buat Konten">
      <div className="mb-3 flex items-center gap-2">
        <h1 className="min-w-0 flex-1 font-display text-[26px] leading-tight text-aurum-text">
          Buat Konten
        </h1>
        <Button variant="ghost" disabled={busy} onClick={onClose}>
          Batal
        </Button>
      </div>

      {(!product || changing) && (
        <>
          {product && (
            <div className="mb-2">
              <Button variant="ghost" size="sm" onClick={() => setChanging(false)}>
                Batal ganti
              </Button>
              <p className="px-1 text-sm font-semibold text-aurum-text-muted">
                Kalau pilih produk lain, foto, video, dan caption {product.kode} di sini dibuang.
              </p>
            </div>
          )}
          <ProductPicker onSelect={selectProduct} />
        </>
      )}
      {/* Hidden, not removed: a paid video or photo in here must survive opening the picker. */}
      {product && (
        <div key={product.kode} hidden={changing}>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="flex flex-col gap-2">
              <PhotoRow
                photo={product.image}
                title={product.kode}
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setChanging(true)}
                  >
                    Ganti
                  </Button>
                }
              />
              <PostPhoto url={photos[0]} alt="Foto pertama konten" />
              <PhotoPicker
                options={[...posters, ...photoOptionsForProduct(product)]}
                selected={photos}
                multiple={allowsManyPhotos(contentType)}
                onToggle={(url) => setPhotos((prev) => togglePhotoUrl(prev, url, contentType))}
              />
            </div>
            <div className="flex flex-col gap-4 rounded-[22px] bg-aurum-surface p-3.5 xl:grid xl:grid-cols-2 xl:items-start xl:gap-6">
              <div className="contents xl:flex xl:flex-col xl:gap-4">
                <ChoiceChips
                  label="Format"
                  options={TYPE_OPTIONS}
                  value={[contentType]}
                  onToggle={changeContentType}
                />
                <ChoiceChips
                  label="Tema"
                  options={THEME_OPTIONS}
                  value={[theme]}
                  onToggle={setTheme}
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
                <div hidden={contentType !== "reel"}>
                  <VideoPanel
                    productKode={product.kode}
                    notes={notes}
                    photos={photos}
                    onVideo={handleVideo}
                  />
                </div>
              </div>
              <CaptionFields
                caption={caption}
                hashtags={hashtags}
                notes={notes}
                generating={generating}
                disabled={creating || photos.length === 0}
                captionRef={captionRef}
                onCaption={setCaption}
                onHashtags={setHashtags}
                onNotes={setNotes}
                onRemake={makeCaption}
              />
            </div>
          </div>

          <NewPostBar
            missing={missing}
            photoCount={photos.length}
            hasCaption={!!caption.trim()}
            generating={generating}
            creating={creating}
            onCaption={makeCaption}
            onSave={handleSave}
          />
        </div>
      )}
    </section>
  );
}
