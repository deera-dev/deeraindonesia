import { cldUrl } from "@deera/shared/lib/cloudinary";

export default function PrintPhotoPicker({
  title,
  photos,
  selected,
  max,
  onChange,
}: {
  title: string;
  photos: string[];
  selected: string[];
  max: number;
  onChange: (next: string[]) => void;
}) {
  if (photos.length === 0) return null;
  return (
    <fieldset className="mt-3">
      <legend className="font-body text-sm font-bold text-aurum-text-muted mb-2">
        {title}, {selected.length} dari {max}
      </legend>
      <div className="flex flex-wrap gap-2">
        {photos.map((url, i) => {
          const on = selected.includes(url);
          return (
            <button
              key={url}
              type="button"
              aria-pressed={on}
              aria-label={`${title} ${i + 1}`}
              disabled={!on && selected.length >= max}
              onClick={() => onChange(on ? selected.filter((u) => u !== url) : [...selected, url])}
              className={`w-14 h-[4.5rem] rounded-xl overflow-hidden border-2 ${
                on ? "border-aurum-accent" : "border-transparent opacity-45"
              }`}
            >
              <img
                src={cldUrl(url, { width: 112, height: 144, crop: "fill" })}
                alt=""
                className="w-full h-full object-cover"
              />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
