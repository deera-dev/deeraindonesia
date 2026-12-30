import { toast } from "@deera/shared/features/toast/hooks";
import {
  createPlacesSessionToken,
  getPlaceLocation,
  type LatLng,
  type PlaceSuggestion,
  searchPlaceSuggestions,
} from "@deera/shared/lib/geocode";
import { useEffect, useRef, useState } from "react";

export default function PetaSearchBox({
  onPick,
  onLocate,
  locating,
  floating = false,
}: {
  onPick: (loc: LatLng, label: string) => void;
  onLocate: () => void;
  locating: boolean;
  floating?: boolean;
}) {
  const [text, setText] = useState("");
  const [items, setItems] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const tokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const reqRef = useRef(0);
  const skipRef = useRef(false);
  const errToastedRef = useRef(false);

  useEffect(() => {
    if (skipRef.current) {
      skipRef.current = false;
      return;
    }
    const q = text.trim();
    const id = ++reqRef.current;
    if (q.length < 3) {
      setItems([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        tokenRef.current ??= await createPlacesSessionToken();
        const res = await searchPlaceSuggestions(q, tokenRef.current);
        if (id === reqRef.current) {
          setItems(res);
          setOpen(true);
        }
      } catch {
        if (id !== reqRef.current) return;
        setItems([]);
        if (!errToastedRef.current) {
          errToastedRef.current = true;
          toast.error("Pencarian toko gagal. Coba lagi, atau tempel link Google Maps tokonya.");
        }
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [text]);

  async function pick(item: PlaceSuggestion) {
    skipRef.current = true;
    setText(item.text);
    setItems([]);
    setOpen(false);
    try {
      const loc = await getPlaceLocation(item.prediction);
      tokenRef.current = null;
      if (loc) onPick(loc, item.text);
      else toast.error("Lokasi tidak ditemukan.");
    } catch {
      toast.error("Gagal mengambil lokasi dari hasil pencarian.");
    }
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={() => items.length && setOpen(true)}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Cari alamat / tempat..."
        className={
          floating
            ? "w-full bg-aurum-surface backdrop-blur shadow-lg rounded-full pl-4 pr-12 py-3 text-sm text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:ring-2 focus:ring-aurum-accent transition"
            : "w-full bg-aurum-surface border border-aurum-border pl-3 pr-11 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
        }
      />
      <button
        type="button"
        onClick={onLocate}
        disabled={locating}
        title="Pakai lokasi saya"
        aria-label="Pakai lokasi saya"
        className="absolute right-0 top-0 h-full w-11 flex items-center justify-center text-aurum-text-muted hover:text-aurum-accent disabled:opacity-40 transition"
      >
        <svg
          viewBox="0 0 24 24"
          className={`w-5 h-5 ${locating ? "animate-pulse" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
          <circle cx="12" cy="12" r="7" />
        </svg>
      </button>
      {open && items.length > 0 && (
        <ul className="absolute z-20 left-0 right-0 mt-2 bg-aurum-surface border border-transparent shadow-xl rounded-2xl overflow-hidden max-h-60 overflow-y-auto">
          {items.map((it) => (
            <li key={it.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(it)}
                className="w-full text-left px-3 py-2 text-sm text-aurum-text hover:bg-aurum-surface-raised border-b border-aurum-border last:border-0"
              >
                {it.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
