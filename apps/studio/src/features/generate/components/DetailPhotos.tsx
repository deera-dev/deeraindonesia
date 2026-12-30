import { PhotoSlot } from "../../../shared/components/ui/PhotoSlot";
import { type GenerateForm, IMAGE_SLOTS } from "../hooks";

type SlotKey = keyof GenerateForm["productImages"];

const DETAIL_SLOTS = IMAGE_SLOTS.filter((s) => s.detail);

/** Close-ups of the main colour. Always open, because almost every set has them. */
export function DetailPhotos({
  images,
  isUploading,
  onFile,
  onClear,
}: {
  images: GenerateForm["productImages"];
  isUploading: (key: string) => boolean;
  onFile: (key: SlotKey, file: File) => void;
  onClear: (key: SlotKey) => void;
}) {
  const filled = DETAIL_SLOTS.filter((s) => images[s.key]).length;
  return (
    <section aria-label="Foto detail" className="border-t border-aurum-border pb-1 pt-3">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="font-body text-base font-extrabold text-aurum-text">Foto detail</h2>
        <span className="text-sm font-semibold tabular-nums text-aurum-text-muted">
          {filled} dari {DETAIL_SLOTS.length} terisi
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-[repeat(auto-fill,minmax(104px,150px))]">
        {DETAIL_SLOTS.map((s) => {
          const label = s.label.replace("Detail ", "");
          // A filled box hides its own label, so the name moves under it.
          const caption = images[s.key] ? label : s.hint;
          return (
            <div key={s.key} className="min-w-0">
              <PhotoSlot
                className="h-auto w-full aspect-[3/4]"
                label={label}
                name={s.label}
                value={images[s.key]}
                uploading={isUploading(s.key)}
                onFiles={([file]) => file && onFile(s.key, file)}
                onClear={() => onClear(s.key)}
              />
              {caption && (
                <p className="mt-1 text-sm leading-snug text-aurum-text-muted">{caption}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
