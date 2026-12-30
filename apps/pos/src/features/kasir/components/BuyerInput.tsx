import { fieldInputClass } from "@deera/shared/components/aurum";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { personPicks } from "@deera/shared/lib/fieldPicks";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LocalPelanggan, LocalSale } from "../../../lib/db";
import { addPelanggan, findPelangganByNama, searchPelanggan } from "../../pelanggan";
import { regularBuyers } from "../suggest";

const NO_SALES: LocalSale[] = [];

export default function BuyerInput({
  value,
  onChange,
  onSelect,
  disabled,
  recentSales = NO_SALES,
  menuBelow = false,
  inColumn = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onSelect: (pelanggan: LocalPelanggan) => void;
  disabled?: boolean;
  /** Offers the buyers who come most while the field is empty. */
  recentSales?: LocalSale[];
  /** Opens the suggestions under the field instead of above it. */
  menuBelow?: boolean;
  /** At the top of a column that opens with the name filled in: suggestions wait for a change and open under the field. */
  inColumn?: boolean;
}) {
  const [suggestions, setSuggestions] = useState<LocalPelanggan[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const picked = useRef<string | null>(inColumn ? value : null);
  const regulars = useMemo(() => regularBuyers(recentSales), [recentSales]);
  const inputRef = useFieldPicks(
    value.trim()
      ? personPicks(suggestions, (p) => pickAndClose(() => onSelect(p), p.nama))
      : regulars.map((nama) => ({ label: nama, onPick: () => pickRegular(nama) })),
  );

  function pickAndClose(fill: () => void, nama: string) {
    picked.current = nama;
    fill();
    setOpen(false);
    inputRef.current?.blur();
  }
  async function pickRegular(nama: string) {
    const known = await findPelangganByNama(nama);
    // Customers who share a name: the keyboard stays open to choose one.
    if (known.length > 1) onChange(nama);
    else pickAndClose(() => (known[0] ? onSelect(known[0]) : onChange(nama)), nama);
  }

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
        setOpen(res.length > 0 && value !== picked.current);
        picked.current = null;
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
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        disabled={disabled}
        placeholder="Nama pembeli (opsional)"
        autoComplete="off"
        autoCapitalize="characters"
        className={`${fieldInputClass} ${menuBelow ? "!bg-aurum-surface" : ""}`}
      />

      {open && (
        <div
          className={`absolute left-0 right-0 rounded-2xl bg-aurum-surface border border-aurum-border shadow-lg z-40 max-h-48 overflow-y-auto ${
            menuBelow || inColumn ? "top-full mt-1" : "bottom-full mb-1"
          }`}
        >
          {suggestions.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelect(p);
                setOpen(false);
              }}
              className="w-full text-left px-4 py-3 min-h-12 hover:bg-aurum-accent-soft border-b border-aurum-border last:border-0 transition"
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
