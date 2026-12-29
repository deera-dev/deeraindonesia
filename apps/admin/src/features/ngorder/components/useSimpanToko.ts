import { geocodeAddressMulti, type LatLng } from "@deera/shared/lib/geocode";
import {
  buildGeocodeQueries,
  useCreateTokoMutation,
  useSetTokoLocationMutation,
  useUpdateTokoMutation,
} from "../hooks";
import type { Toko, TokoPatch } from "../schema";

export function useSimpanToko(initial: Toko | null) {
  const createMutation = useCreateTokoMutation();
  const updateMutation = useUpdateTokoMutation();
  const locationMutation = useSetTokoLocationMutation();
  const saving = createMutation.isPending || updateMutation.isPending || locationMutation.isPending;

  async function simpan(
    patch: TokoPatch & { nama: string },
    pin: LatLng | null,
    pinChanged: boolean,
  ): Promise<Toko> {
    const row = initial
      ? await updateMutation.mutateAsync({ id: initial.id, patch })
      : await createMutation.mutateAsync(patch);
    if (pin && pinChanged) {
      await locationMutation.mutateAsync({
        id: row.id,
        lat: pin.lat,
        lng: pin.lng,
        source: "manual",
      });
    } else if (!pin && row.lat == null && patch.alamat?.trim()) {
      try {
        const loc = await geocodeAddressMulti(
          buildGeocodeQueries({ ...row, alamat: patch.alamat, daerah: patch.daerah }),
        );
        if (loc) {
          await locationMutation.mutateAsync({
            id: row.id,
            lat: loc.lat,
            lng: loc.lng,
            source: "auto",
          });
        }
      } catch {}
    }
    return row;
  }

  return { saving, simpan };
}
