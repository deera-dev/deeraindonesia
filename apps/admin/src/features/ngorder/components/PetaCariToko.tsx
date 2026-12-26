import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import {
  fetchPlaceDetails,
  type LatLng,
  type PlaceDetailsResult,
  type PlaceSearchResult,
  type QuotaError,
  searchPlacesText,
} from "@deera/shared/lib/geocode";
import { type FormEvent, useState } from "react";
import {
  buildTokoPayloadFromPlace,
  isDuplicateToko,
  isGoogleMapsLink,
  parseGoogleMapsUrlLocal,
  useCreateTokoMutation,
  useResolveGoogleMapsLinkMutation,
  useSetTokoLocationMutation,
} from "../hooks";
import type { ResolvedMapsLink, Toko } from "../schema";

type CariResult = Omit<PlaceSearchResult, "place"> & {
  place: PlaceSearchResult["place"] | null;
  fromLink?: boolean;
  mapsUrl?: string;
};

export default function PetaCariToko({
  tokoList,
  center,
  onClose,
}: {
  tokoList: Toko[];
  center: LatLng | null;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const createToko = useCreateTokoMutation();
  const setLocation = useSetTokoLocationMutation();
  const resolveLink = useResolveGoogleMapsLinkMutation();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CariResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(() => new Set());
  const [linkError, setLinkError] = useState("");

  async function handleLinkSearch(link: string) {
    // Kalau link yang ditempel SUDAH lengkap (bukan short link share.google
    // dkk — mis. admin buka link-nya sendiri di browser lalu copy URL hasil
    // redirect), parse langsung di browser tanpa lewat server sama sekali —
    // jadi tidak tergantung resolve-maps-link (yang bisa gagal kalau Google
    // block fetch server-to-server).
    let resolved: ResolvedMapsLink | null = parseGoogleMapsUrlLocal(link);
    if (!resolved) {
      try {
        resolved = await resolveLink.mutateAsync(link);
      } catch (err) {
        const msg = (err as Error).message ?? "Gagal membaca link Google Maps.";
        setLinkError(msg);
        toast.error(msg);
        setResults([]);
        return;
      }
    }
    if (!resolved.nama) {
      const msg = "Nama toko tidak terbaca dari link ini, coba cari manual pakai nama toko.";
      setLinkError(msg);
      toast.error(msg);
      setResults([]);
      return;
    }
    const searchCenter =
      resolved.lat != null && resolved.lng != null
        ? { lat: resolved.lat, lng: resolved.lng }
        : center;
    const found = await searchPlacesText(resolved.nama, { center: searchCenter });
    if (found.length > 0 || resolved.lat == null || resolved.lng == null) {
      setResults(found);
      return;
    }
    setResults([
      {
        id: `gmaps-link-${resolved.lat}-${resolved.lng}`,
        nama: resolved.nama,
        alamat: "",
        lat: resolved.lat,
        lng: resolved.lng,
        place: null,
        fromLink: true,
        mapsUrl: resolved.mapsUrl,
      },
    ]);
  }

  async function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 3 || searching) return;
    setSearching(true);
    setLinkError("");
    try {
      if (isGoogleMapsLink(q)) await handleLinkSearch(q);
      else setResults(await searchPlacesText(q, { center }));
    } catch (err) {
      setResults([]);
      toast.error(
        (err as QuotaError)?.quotaExceeded
          ? (err as Error).message
          : "Pencarian toko gagal. Coba lagi, atau tempel link Google Maps tokonya.",
      );
    } finally {
      setSearching(false);
    }
  }

  async function handleAdd(item: CariResult) {
    setAddingId(item.id);
    try {
      let details: PlaceDetailsResult | null = null;
      if (item.place) {
        try {
          details = await fetchPlaceDetails(item.place);
        } catch {}
      }
      const row = await createToko.mutateAsync(buildTokoPayloadFromPlace(item, details));
      await setLocation.mutateAsync({
        id: row.id,
        lat: item.lat,
        lng: item.lng,
        source: item.fromLink ? "google-link" : "google",
      });
      setAddedIds((prev) => new Set(prev).add(item.id));
      toast.success(`"${item.nama}" ditambahkan.`);
    } catch (err) {
      toast.error(friendlyError("menambah toko", err));
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <h2 className="font-body text-sm text-aurum-text">Cari Toko di Google</h2>
          <button
            aria-label="Tutup"
            type="button"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-2xl w-8 h-8"
          >
            ×
          </button>
        </div>

        <form
          onSubmit={handleSearch}
          className="flex gap-2 p-4 border-b border-aurum-border flex-shrink-0"
        >
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Mis. toko gamis Tegal, atau tempel link Google Maps"
            className="flex-1 min-w-0 bg-aurum-bg border border-aurum-border px-3 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
          />
          <button
            type="submit"
            disabled={query.trim().length < 3 || searching}
            className="px-4 py-2 text-xs font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-40"
          >
            {searching ? "..." : "Cari"}
          </button>
        </form>

        {linkError ? (
          <p className="px-4 py-2 text-xs text-red-500 border-b border-aurum-border flex-shrink-0">
            {linkError}
          </p>
        ) : (
          <p className="px-4 py-2 text-xs text-aurum-text-muted border-b border-aurum-border flex-shrink-0">
            Link pendek seperti share.google kadang ditolak Google kalau dibaca dari server — kalau
            gagal, buka link itu di browser HP dulu, lalu tempel URL hasilnya (yang diawali
            google.com/maps/...).
          </p>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-aurum-border">
          {results && results.length === 0 && (
            <p className="text-sm text-aurum-text-muted py-8 text-center">Tidak ada hasil.</p>
          )}
          {(results ?? []).map((r) => {
            const exists = addedIds.has(r.id) || isDuplicateToko(r, tokoList);
            return (
              <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-aurum-text truncate">{r.nama}</p>
                  <p className="text-xs text-aurum-text-muted line-clamp-2">
                    {r.alamat || (r.fromLink ? `${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}` : "")}
                  </p>
                  {r.fromLink && (
                    <p className="text-xs text-amber-600 mt-0.5">
                      Dari link - tidak ketemu di pencarian Google, alamat/no HP isi manual nanti
                      {r.mapsUrl && (
                        <>
                          {" · "}
                          <a
                            href={r.mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="underline"
                          >
                            Cek di Maps
                          </a>
                        </>
                      )}
                    </p>
                  )}
                </div>
                {exists ? (
                  <span className="flex-shrink-0 text-xs text-aurum-text-muted">
                    {addedIds.has(r.id) ? "✓ Ditambah" : "Sudah ada"}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAdd(r)}
                    disabled={addingId != null}
                    className="flex-shrink-0 px-3 py-1.5 text-xs font-body border border-aurum-accent text-aurum-accent hover:bg-aurum-accent hover:text-white transition disabled:opacity-40"
                  >
                    {addingId === r.id ? "..." : "Tambah"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
