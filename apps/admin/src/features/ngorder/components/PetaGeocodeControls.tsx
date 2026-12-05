import { mapQuota } from "@deera/shared/features/map-quota/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { geocodeAddressMulti } from "@deera/shared/lib/geocode";
import { useMemo, useState } from "react";
import {
  usePelangganNamaNeedingGeocodeQuery,
  usePelangganNeedingGeocodeQuery,
  useSetPelangganLocationMutation,
} from "../../pelanggan";
import {
  buildPelangganGeocodeQueries,
  extractDaerahFromNama,
  isApproxGeocodeMatch,
} from "../../pelanggan/utils";
import { buildGeocodeQueries, tokoNeedingGeocode, useSetTokoLocationMutation } from "../hooks";
import type { Toko } from "../schema";

interface GeocodeHit {
  lat: number;
  lng: number;
  matchedQuery: string;
}

interface BatchConfig<T> {
  buildQueries: (item: T) => Array<string | null>;
  onLocate: (item: T, loc: GeocodeHit) => Promise<unknown>;
}

interface Phase {
  count: number;
  run: (doneBefore: number) => Promise<{ ok: number; quota: boolean }>;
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
        .filter((x): x is { p: (typeof x)["p"]; daerahQuery: string } => !!x.daerahQuery),
    [pelangganNamaNeeding],
  );
  const total = tokoNeeding.length + pelangganNeeding.length + namaCandidates.length;

  async function runBatch<T>(
    items: T[],
    doneBefore: number,
    grandTotal: number,
    { buildQueries, onLocate }: BatchConfig<T>,
  ) {
    let ok = 0;
    for (let i = 0; i < items.length; i++) {
      try {
        const loc: GeocodeHit | null = await geocodeAddressMulti(buildQueries(items[i] as T));
        if (loc) {
          await onLocate(items[i] as T, loc);
          ok++;
        }
      } catch (err) {
        if ((err as { quotaExceeded?: boolean } | undefined)?.quotaExceeded) {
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
    const phase = <T,>(items: T[], cfg: BatchConfig<T>): Phase => ({
      count: items.length,
      run: (doneBefore) => runBatch(items, doneBefore, total, cfg),
    });
    const phases: Phase[] = [
      phase(tokoNeeding, {
        buildQueries: buildGeocodeQueries,
        onLocate: (t, loc) =>
          setTokoLocation.mutateAsync({ id: t.id, lat: loc.lat, lng: loc.lng, source: "auto" }),
      }),
      phase(pelangganNeeding, {
        buildQueries: (p) => buildPelangganGeocodeQueries(p.alamat),
        onLocate: (p, loc) =>
          setPelangganLocation.mutateAsync({
            id: p.id,
            lat: loc.lat,
            lng: loc.lng,
            source: isApproxGeocodeMatch(p.alamat, loc.matchedQuery) ? "approx-daerah" : "auto",
          }),
      }),
      phase(namaCandidates, {
        buildQueries: (x) => [x.daerahQuery],
        onLocate: (x, loc) =>
          setPelangganLocation.mutateAsync({
            id: x.p.id,
            lat: loc.lat,
            lng: loc.lng,
            source: "approx-nama",
          }),
      }),
    ];
    for (const ph of phases) {
      if (!ph.count) continue;
      const r = await ph.run(done);
      ok += r.ok;
      done += ph.count;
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
