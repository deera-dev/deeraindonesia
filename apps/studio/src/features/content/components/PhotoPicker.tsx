import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Label } from "../../../shared/components/ui/Field";
import { MAX_PHOTOS, type PhotoOption } from "../hooks";

export function PhotoPicker({
  options,
  selected,
  multiple,
  onToggle,
}: {
  options: PhotoOption[];
  selected: string[];
  multiple: boolean;
  onToggle: (url: string) => void;
}) {
  if (options.length === 0) {
    return <p className="text-sm text-aurum-danger">Produk ini belum punya foto di katalog.</p>;
  }
  return (
    <div>
      <Label>
        {multiple ? `Foto (pilih sampai ${MAX_PHOTOS}, urutan sesuai klik)` : "Foto (pilih satu)"}
      </Label>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const index = selected.indexOf(o.url);
          return (
            <button
              key={o.url}
              type="button"
              onClick={() => onToggle(o.url)}
              aria-pressed={index >= 0}
              aria-label={o.label}
              className={`relative h-24 w-20 overflow-hidden rounded-lg border-2 ${
                index >= 0
                  ? "border-aurum-accent"
                  : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <img
                src={cldUrl(o.url, { width: 240 })}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              {index >= 0 && multiple && (
                <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-aurum-accent text-[10px] font-bold text-aurum-bg">
                  {index + 1}
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 bg-black/55 px-1 text-[10px] text-white">
                {o.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
