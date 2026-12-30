import { PhotoTile } from "@deera/shared/components/aurum";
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
      <p className="mb-1 text-sm font-bold text-aurum-text-muted">
        {multiple ? `Pilih sampai ${MAX_PHOTOS} foto, urutannya sesuai tap` : "Pilih satu foto"}
      </p>
      <div className="flex gap-2 overflow-x-auto p-1 lg:flex-wrap">
        {options.map((o) => {
          const index = selected.indexOf(o.url);
          return (
            <div key={o.url} className="w-[84px] shrink-0">
              <PhotoTile
                photo={o.url}
                title={<span className="text-[13px]">{o.label}</span>}
                openLabel={o.label}
                count={index >= 0 && multiple ? index + 1 : undefined}
                pressed={index >= 0}
                selected={index >= 0}
                width={240}
                onOpen={() => onToggle(o.url)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
