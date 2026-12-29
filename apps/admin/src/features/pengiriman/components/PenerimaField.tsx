import { fieldInputClass, fieldLabelClass } from "@deera/shared/components/aurum";
import { useEffect, useRef, useState } from "react";
import { searchPelanggan } from "../../pelanggan";
import type { Pelanggan } from "../../pelanggan/schema";

/** Receiver name with suggestions from the receiver list. */
export default function PenerimaField({
  value,
  linked,
  onType,
  onPick,
}: {
  value: string;
  linked: boolean;
  onType: (value: string) => void;
  onPick: (pelanggan: Pelanggan) => void;
}) {
  const [suggestions, setSuggestions] = useState<Pelanggan[]>([]);
  const [open, setOpen] = useState(false);
  const skipSearchRef = useRef(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }
    const q = value.trim();
    if (!q) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      searchPelanggan(q)
        .then((res) => {
          if (cancelled) return;
          setSuggestions(res);
          setOpen(res.length > 0);
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function pick(p: Pelanggan) {
    skipSearchRef.current = true;
    setSuggestions([]);
    setOpen(false);
    onPick(p);
  }

  return (
    <div ref={wrapperRef} className="relative font-body">
      <label className="block">
        <span className={fieldLabelClass}>Penerima</span>
        <input
          type="text"
          value={value}
          onChange={(e) => onType(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          className={fieldInputClass}
          placeholder="Nama penerima barang"
          autoComplete="off"
          required
        />
      </label>
      {linked && (
        <p className="mt-1 text-sm font-semibold text-aurum-success">
          Terhubung ke daftar penerima
        </p>
      )}
      {open && (
        <div className="absolute top-full inset-x-0 mt-1 z-20 max-h-64 overflow-y-auto rounded-2xl bg-aurum-surface shadow-lg divide-y divide-aurum-border">
          {suggestions.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => pick(p)}
              className="w-full min-h-11 px-4 py-2.5 text-left hover:bg-aurum-surface-raised"
            >
              <span className="block text-base font-bold text-aurum-text">{p.nama}</span>
              {(p.no_hp || p.ekspedisi_biasa) && (
                <span className="block text-sm text-aurum-text-muted">
                  {[p.no_hp, p.ekspedisi_biasa ? `biasa: ${p.ekspedisi_biasa}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
              {p.alamat && (
                <span className="block truncate text-sm text-aurum-text-muted">{p.alamat}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
