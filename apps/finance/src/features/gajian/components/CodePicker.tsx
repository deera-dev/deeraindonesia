import { choiceChipClass } from "@deera/shared/components/aurum/ChoiceChips";
import { useId, useState } from "react";
import { inputCls, labelCls, linkCls } from "../../../shared/lib/format";
import type { ProdukOption } from "../schema";

const SHOWN = 9;
const plain = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
const numberIn = (kode: string) => Number(/\d+/.exec(kode)?.[0] ?? 0);

/** Codes this person already sews first, then the newest ones. */
export function codesToOffer(produkList: ProdukOption[], search: string, own: string[]) {
  const q = plain(search);
  const rank = (kode: string) => (own.includes(kode) ? 1 : 0);
  return produkList
    .map((p) => p.kode)
    .filter((kode) => plain(kode).includes(q))
    .sort((a, b) => rank(b) - rank(a) || numberIn(b) - numberIn(a) || a.localeCompare(b));
}

interface CodePickerProps {
  value: string;
  produkList: ProdukOption[];
  own: string[];
  /** "" opens the search again. */
  onPick: (kode: string) => void;
}

/** Type a few digits and tap the code. */
export default function CodePicker({ value, produkList, own, onPick }: CodePickerProps) {
  const id = useId();
  const [search, setSearch] = useState("");

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-aurum-surface-raised px-4">
        <p className="min-w-0 break-words font-body text-base font-extrabold text-aurum-text">
          {value}
        </p>
        <button
          type="button"
          onClick={() => onPick("")}
          className={`${linkCls} min-h-12 shrink-0`}
          aria-label="Ganti kode"
        >
          Ganti
        </button>
      </div>
    );
  }

  const codes = codesToOffer(produkList, search, own);
  const typed = search.trim().toUpperCase();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className={labelCls}>
        Kode
      </label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        enterKeyHint="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          if (codes.length === 1) onPick(codes[0] as string);
        }}
        placeholder="Ketik angkanya, misal 121"
        className={inputCls}
      />
      <div role="group" aria-label="Pilih kode" className="flex flex-wrap gap-2">
        {codes.slice(0, SHOWN).map((kode) => (
          <button
            key={kode}
            type="button"
            onClick={() => onPick(kode)}
            className={choiceChipClass(false)}
          >
            {kode}
          </button>
        ))}
        {codes.length === 0 && typed && (
          <button type="button" onClick={() => onPick(typed)} className={choiceChipClass(false)}>
            Pakai {typed}, belum ada di produk
          </button>
        )}
      </div>
    </div>
  );
}
