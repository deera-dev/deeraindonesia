import { Button } from "@deera/shared/components/aurum";
import type { PlaceSearchResult } from "@deera/shared/lib/geocode";

export type CariResult = Omit<PlaceSearchResult, "place"> & {
  place: PlaceSearchResult["place"] | null;
  fromLink?: boolean;
  mapsUrl?: string;
};

export default function CariTokoRow({
  result: r,
  added,
  exists,
  adding,
  disabled,
  onAdd,
}: {
  result: CariResult;
  added: boolean;
  exists: boolean;
  adding: boolean;
  disabled: boolean;
  onAdd: () => void;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-body text-base font-semibold text-aurum-text truncate">{r.nama}</p>
        <p className="text-sm text-aurum-text-muted line-clamp-2">
          {r.alamat || (r.fromLink ? `${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}` : "")}
        </p>
        {r.fromLink && (
          <p className="text-xs text-amber-600 mt-0.5">
            Dari link - tidak ketemu di pencarian Google, alamat dan no HP diisi manual nanti
            {r.mapsUrl && (
              <>
                {" · "}
                <a href={r.mapsUrl} target="_blank" rel="noreferrer" className="underline">
                  Cek di Maps
                </a>
              </>
            )}
          </p>
        )}
      </div>
      {exists ? (
        <span className="flex-shrink-0 text-sm text-aurum-text-muted">
          {added ? "Sudah ditambah" : "Sudah ada"}
        </span>
      ) : (
        <Button variant="outline" size="sm" onClick={onAdd} disabled={disabled} loading={adding}>
          Tambah
        </Button>
      )}
    </div>
  );
}
