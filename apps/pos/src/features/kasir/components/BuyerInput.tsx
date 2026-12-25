import { useEffect, useRef, useState } from "react";
import type { LocalPelanggan } from "../../../lib/db";
import { addPelanggan, searchPelanggan } from "../../pelanggan";

export default function BuyerInput({
  value,
  onChange,
  onSelect,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  onSelect: (pelanggan: LocalPelanggan) => void;
  disabled?: boolean;
}) {
  const [suggestions, setSuggestions] = useState<LocalPelanggan[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!value.trim()) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    let cancelled = false;
    searchPelanggan(value).then((res: LocalPelanggan[]) => {
      if (!cancelled) {
        setSuggestions(res);
        setOpen(res.length > 0);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [value]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const exactMatch = suggestions.find((p) => p.nama.toLowerCase() === value.toLowerCase());

  return (
    <div ref={ref} className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        disabled={disabled}
        placeholder="Nama pembeli (opsional)"
        className="w-full bg-aurum-bg border-2 border-aurum-border px-4 py-3 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition placeholder:text-aurum-text-muted/70"
      />

      {open && (
        <div className="absolute bottom-full left-0 right-0 bg-aurum-surface border-2 border-aurum-border border-b-0 shadow-lg z-20 max-h-48 overflow-y-auto">
          {suggestions.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelect(p);
                setOpen(false);
              }}
              className="w-full text-left px-4 py-4 hover:bg-aurum-accent-soft border-b border-aurum-border last:border-0 transition"
            >
              <p className="text-base font-medium text-aurum-text">{p.nama}</p>
              {p.no_hp && <p className="text-sm text-aurum-text mt-0.5">{p.no_hp}</p>}
            </button>
          ))}

          {value.trim() && !exactMatch && (
            <button
              type="button"
              onClick={async () => {
                const np = await addPelanggan({
                  nama: value.trim().toUpperCase(),
                });
                onSelect(np);
                setOpen(false);
              }}
              className="w-full text-left px-4 py-4 text-base text-aurum-accent hover:bg-aurum-accent-soft transition border-t-2 border-aurum-border"
            >
              + Simpan <strong>"{value.trim()}"</strong> sebagai pelanggan
            </button>
          )}
        </div>
      )}
    </div>
  );
}
