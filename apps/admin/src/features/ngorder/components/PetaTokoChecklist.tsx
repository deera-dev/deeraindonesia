import { Button, OverflowMenu } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { geocodeAddressMulti } from "@deera/shared/lib/geocode";
import SosmedLinks from "../../../shared/components/SosmedLinks";
import {
  buildGeocodeQueries,
  buildGmapsPlaceUrl,
  KESAN_LABEL,
  parseSosmed,
  STATUS_APPROACH_LABEL,
  useSetTokoLocationMutation,
} from "../hooks";
import type { Kesan, Toko } from "../schema";

const KESAN_CLS: Record<Kesan, string> = {
  tertarik: "text-aurum-success",
  belum_tertarik: "text-aurum-danger",
};

export default function PetaTokoChecklist({
  tokoList,
  selected,
  onToggle,
  onOpen,
  onEdit,
  onPlacePin,
}: {
  tokoList: Toko[];
  selected: ReadonlyMap<string, unknown>;
  onToggle: (t: Toko) => void;
  onOpen: (t: Toko) => void;
  onEdit?: (t: Toko) => void;
  onPlacePin: (t: Toko) => void;
}) {
  const setTokoLocation = useSetTokoLocationMutation();

  async function handleCariTitik(t: Toko) {
    try {
      const loc = await geocodeAddressMulti(buildGeocodeQueries(t));
      if (!loc) {
        toast.error(
          `Lokasi "${t.nama}" tidak ketemu. Sederhanakan alamat, atau pakai "Taruh pin di peta".`,
        );
        return;
      }
      await setTokoLocation.mutateAsync({ id: t.id, ...loc, source: "auto" });
      toast.success(`${t.nama} sudah ada di peta.`);
    } catch (err) {
      toast.error(friendlyError("mencari titik lokasi", err));
    }
  }

  if (tokoList.length === 0) {
    return (
      <p className="text-sm text-aurum-text-muted py-6 text-center px-4">
        Tidak ada toko yang cocok.
      </p>
    );
  }

  return (
    <div className="divide-y divide-aurum-border">
      {tokoList.map((t) => {
        const hasLoc = t.lat != null && t.lng != null;
        const isSelected = selected.has(t.id);
        const gmaps = buildGmapsPlaceUrl(t);
        return (
          <div key={t.id} className="pl-4 pr-2 py-1.5 font-body">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={
                  isSelected ? `Keluarkan ${t.nama} dari rencana` : `Masukkan ${t.nama} ke rencana`
                }
                aria-pressed={isSelected}
                onClick={() => onToggle(t)}
                className="flex-1 min-w-0 min-h-14 flex items-center gap-3 text-left"
              >
                <span
                  aria-hidden="true"
                  className={`flex-shrink-0 w-7 h-7 rounded-lg border-2 flex items-center justify-center text-sm font-bold ${
                    isSelected
                      ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                      : "border-aurum-border-strong text-transparent"
                  }`}
                >
                  ✓
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold leading-snug text-aurum-text break-words">
                    {t.nama}
                  </span>
                  <span className="block text-sm text-aurum-text-muted truncate">
                    {[t.daerah, t.alamat].filter(Boolean).join(" · ") || "Alamat belum diisi"}
                  </span>
                  <span className="block text-sm font-semibold text-aurum-text-muted">
                    {STATUS_APPROACH_LABEL[t.status_approach] ?? t.status_approach}
                    {t.kesan && (
                      <span className={KESAN_CLS[t.kesan]}>
                        {" · "}
                        {KESAN_LABEL[t.kesan] ?? t.kesan}
                      </span>
                    )}
                    {!hasLoc && <span className="text-aurum-warning"> · Belum ada titik</span>}
                  </span>
                </span>
              </button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Detail ${t.nama}`}
                onClick={() => onOpen(t)}
              >
                Detail
              </Button>
              <OverflowMenu
                label={`Menu ${t.nama}`}
                items={[
                  ...(hasLoc
                    ? []
                    : [
                        {
                          key: "cari",
                          label: "Cari titik otomatis",
                          onClick: () => handleCariTitik(t),
                        },
                        { key: "pin", label: "Taruh pin di peta", onClick: () => onPlacePin(t) },
                      ]),
                  ...(onEdit ? [{ key: "ubah", label: "Ubah", onClick: () => onEdit(t) }] : []),
                ]}
              />
            </div>
            <SosmedLinks items={parseSosmed(t.media_sosial, t.nama)} className="pl-10">
              {gmaps && (
                <a
                  href={gmaps}
                  target="_blank"
                  rel="noreferrer"
                  className="text-aurum-accent hover:underline"
                >
                  Google Maps
                </a>
              )}
            </SosmedLinks>
          </div>
        );
      })}
    </div>
  );
}
