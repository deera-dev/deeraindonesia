import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useState } from "react";
import type { ProductLike } from "../utils";

const LIMIT = 24;

const kodeNumber = (kode: string) => Number(kode.match(/^D-(\d+)/i)?.[1]) || 0;

export default function ModelPicker({
  products,
  onPick,
}: {
  products: ProductLike[];
  onPick: (product: ProductLike) => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = products
    .filter((p) => !!p.image && (!q || p.kode.toLowerCase().includes(q)))
    .sort((a, b) => kodeNumber(b.kode) - kodeNumber(a.kode));

  return (
    <div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari kode, misalnya 118"
        aria-label="Cari kode model"
        className="w-full lg:block lg:max-w-md h-12 px-5 mb-3 rounded-full border border-transparent bg-aurum-surface font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent"
      />
      {found.length === 0 ? (
        <p className="font-body text-sm text-aurum-text-muted">
          Kodenya nggak ketemu, atau produknya belum punya foto.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {found.slice(0, LIMIT).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPick(p)}
              className="w-[calc(33.333%-0.34rem)] sm:w-32 p-2 rounded-[22px] bg-aurum-surface text-left hover:ring-2 hover:ring-aurum-accent"
            >
              <img
                src={cldUrl(p.image ?? undefined, { width: 240, height: 312, crop: "fill" })}
                alt=""
                loading="lazy"
                className="w-full aspect-[3/4] rounded-2xl object-cover bg-aurum-surface-raised"
              />
              <span className="block px-1 pt-1.5 font-body text-sm font-bold text-aurum-text break-words">
                {p.kode}
              </span>
            </button>
          ))}
        </div>
      )}
      {found.length > LIMIT && (
        <p className="mt-3 font-body text-sm text-aurum-text-muted">
          Masih ada {found.length - LIMIT} kode lagi. Ketik angkanya biar cepat ketemu.
        </p>
      )}
    </div>
  );
}
