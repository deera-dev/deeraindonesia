import { mapQuota } from "@deera/shared/features/map-quota/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { geocodeAddressMulti, type LatLng, type QuotaError } from "@deera/shared/lib/geocode";
import { useMemo, useState } from "react";
import {
  buildPelangganGeocodeQueries,
  extractDaerahFromNama,
  isApproxGeocodeMatch,
  usePelangganNamaNeedingGeocodeQuery,
  usePelangganNeedingGeocodeQuery,
  useSetPelangganLocationMutation,
} from "../../pelanggan";
import { buildGeocodeQueries, tokoNeedingGeocode, useSetTokoLocationMutation } from "../hooks";
import type { Toko } from "../schema";

type MatchedLoc = LatLng & { matchedQuery: string };

interface BatchResult {
  ok: number;
  quota: boolean;
}

interface BatchConfig<T> {
  buildQueries: (item: T) => (string | null | undefined)[];
  onLocate: (item: T, loc: MatchedLoc) => Promise<unknown>;
}

export default function PetaGeocodeControls({ tokoList }: { tokoList: Toko[] }) {
  const setTokoLocation = useSetTokoLocationMutation();
  const setPelangganLocation = useSetPelangganLocationMutation();
  const { data: pelangganNeeding = [] } = usePelangganNeedingGeocodeQuery();
  const { data: pelangganNamaNeeding = [] } = usePelangganNamaNeedingGeocodeQuery();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const tokoNeeding = tokoNeedingGeocode(tokoList);
  const namaCandidates = useMemo(
    () =>
      pelangganNamaNeeding
        .map((p) => ({ p, daerahQuery: extractDaerahFromNama(p.nama) }))
        .flatMap((x) => (x.daerahQuery ? [{ p: x.p, daerahQuery: x.daerahQuery }] : [])),
    [pelangganNamaNeeding],
  );
  const total = tokoNeeding.length + pelangganNeeding.length + namaCandidates.length;

  async function runBatch<T>(
    items: readonly T[],
    doneBefore: number,
    grandTotal: number,
    { buildQueries, onLocate }: BatchConfig<T>,
  ): Promise<BatchResult> {
    let ok = 0;
    for (let i = 0; i < items.length; i++) {
      try {
        const item = items[i]!;
        const loc = await geocodeAddressMulti(buildQueries(item));
        if (loc) {
          await onLocate(item, loc);
          ok++;
        }
      } catch (err) {
        if ((err as QuotaError)?.quotaExceeded) {
          toast.error((err as Error).message);
          return { ok, quota: true };
        }
      }
      setProgress({ done: doneBefore + i + 1, total: grandTotal });
    }
    return { ok, quota: false };
  }

  async function handleRun() {
    if (!total || progress) return;
    setProgress({ done: 0, total });
    let ok = 0;
    let done = 0;
    const phases: { count: number; run: (doneBefore: number) => Promise<BatchResult> }[] = [
      {
        count: tokoNeeding.length,
        run: (d) =>
          runBatch(tokoNeeding, d, total, {
            buildQueries: buildGeocodeQueries,
            onLocate: (t, loc) =>
              setTokoLocation.mutateAsync({ id: t.id, lat: loc.lat, lng: loc.lng, source: "auto" }),
          }),
      },
      {
        count: pelangganNeeding.length,
        run: (d) =>
          runBatch(pelangganNeeding, d, total, {
            buildQueries: (p) => buildPelangganGeocodeQueries(p.alamat),
            onLocate: (p, loc) =>
              setPelangganLocation.mutateAsync({
                id: p.id,
                lat: loc.lat,
                lng: loc.lng,
                source: isApproxGeocodeMatch(p.alamat, loc.matchedQuery) ? "approx-daerah" : "auto",
              }),
          }),
      },
      {
        count: namaCandidates.length,
        run: (d) =>
          runBatch(namaCandidates, d, total, {
            buildQueries: (x) => [x.daerahQuery],
            onLocate: (x, loc) =>
              setPelangganLocation.mutateAsync({
                id: x.p.id,
                lat: loc.lat,
                lng: loc.lng,
                source: "approx-nama",
              }),
          }),
      },
    ];
    for (const phase of phases) {
      if (!phase.count) continue;
      const r = await phase.run(done);
      ok += r.ok;
      done += phase.count;
      if (r.quota) break;
    }
    setProgress(null);
    toast.success(`${ok} titik berhasil ditambahkan.`);
  }

  if (!total && !progress) return null;
  return (
    <button
      type="button"
      onClick={handleRun}
      disabled={!!progress}
      title={`Sisa kuota geocoding hari ini: ${mapQuota.remaining("geocoding")}/${mapQuota.limit("geocoding")}`}
      className="px-3 py-2 text-xs font-editorial tracking-[0.05em] uppercase border border-skin-bdr text-skin-text2 hover:border-skin-accent transition disabled:opacity-60"
    >
      {progress ? `Memproses ${progress.done}/${progress.total}...` : `Lengkapi Titik (${total})`}
    </button>
  );
}
