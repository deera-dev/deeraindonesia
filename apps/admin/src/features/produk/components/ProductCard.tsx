import type { Product } from "@deera/shared/features/products/schema";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { getMarketLabel } from "@deera/shared/lib/marketDay";
import { BADGE_META } from "../utils";

function BadgeIcon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={BADGE_META[name]?.icon} />
    </svg>
  );
}

const LOCS = [
  { key: "gudang", label: "GD" },
  { key: "cideng", label: "CD" },
  { key: "tegalgubug", label: "TG" },
];

export interface StokCounts {
  gudang?: number;
  cideng?: number;
  tegalgubug?: number;
  ngorder?: number;
}

export interface ProductCardProps {
  product: Pick<Product, "kode" | "image" | "variants" | "discontinued">;
  stok?: StokCounts;
  hasStok?: boolean;
  belumKePasar?: string[];
  badge?: string | null;
  keepQty?: number;
  onTap?: () => void;
  onCopyWA?: () => void;
  isCopied?: boolean;
}

export default function ProductCard({
  product: p,
  stok = {},
  hasStok = true,
  belumKePasar = [],
  badge = null,
  keepQty = 0,
  onTap,
  onCopyWA,
  isCopied,
}: ProductCardProps) {
  const bm = badge ? BADGE_META[badge] : null;
  // Total ikut menghitung ngorder (stok dibawa keliling toko) supaya
  // badge "HABIS" tidak salah tampil kalau produk sedang full dibawa
  // ngorder — grid GD/CD/TG di bawah SENGAJA tidak ditambah kolom
  // Ngorder (kartu ini kecil, detailnya ada di ProductDetailModal).
  const total =
    (stok.gudang ?? 0) + (stok.cideng ?? 0) + (stok.tegalgubug ?? 0) + (stok.ngorder ?? 0);
  const isHabis = total === 0 && (hasStok || !p.image);
  const isBelumDiisi = total === 0 && !isHabis;
  const sizeLabel = [...new Set((p.variants ?? []).map((v) => v.size).filter(Boolean))].join(" · ");

  return (
    <article
      className={`${bm ? bm.frame : "bg-aurum-surface border border-transparent hover:border-aurum-accent"} rounded-[22px] p-1.5 transition cursor-pointer flex flex-col overflow-hidden`}
      data-badge={badge ?? undefined}
      onClick={onTap}
    >
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-aurum-surface-raised">
        {p.image ? (
          <img
            src={cldUrl(p.image, { width: 320 })}
            alt={p.kode}
            loading="lazy"
            className={`object-cover w-full h-full ${p.discontinued ? "grayscale opacity-60" : ""}`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-aurum-text-muted/70 text-3xl">
            —
          </div>
        )}

        {p.discontinued && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35">
            <span className="px-3 py-1 bg-slate-800 text-white text-xs font-bold -rotate-6 shadow-lg">
              Sold Out Permanen
            </span>
          </div>
        )}

        {bm && (
          <div
            title={`${bm.tier} · ${bm.label} — ${bm.hint}`}
            aria-label={bm.label}
            className={`absolute top-1.5 left-1.5 w-7 h-7 rounded-full ${bm.bg} text-white flex items-center justify-center shadow-md ring-2 ring-white/70`}
          >
            <BadgeIcon name={badge!} />
          </div>
        )}

        <div className="absolute top-1.5 right-1.5 flex flex-col items-end gap-1">
          <div
            title={isBelumDiisi ? "Stok belum diisi (belum stok opname)" : undefined}
            className={`min-w-[28px] text-center px-2.5 py-1 rounded-full text-sm font-bold shadow-md ${
              isHabis
                ? "text-white bg-aurum-danger"
                : isBelumDiisi
                  ? "text-aurum-text-muted bg-aurum-surface-raised"
                  : total < 5
                    ? "text-white bg-aurum-warning"
                    : "text-white bg-aurum-success"
            }`}
          >
            {isHabis ? "HABIS" : isBelumDiisi ? "–" : total}
          </div>
          {/* BUG FIX (November 2026) — laporan admin: stok yang terlihat
              tidak mencerminkan barang yang sudah dipesan via Keep (POS),
              bikin tim gudang & tim pasar bingung. Stok di atas SENGAJA
              tidak dikurangi (Keep bukan penjualan, lihat CLAUDE.md §8) —
              badge ini cuma info tambahan, bukan ubah angka stok asli. */}
          {keepQty > 0 && (
            <div
              title={`${keepQty} unit sudah dipesan via Keep (belum dibayar) — belum dikurangi dari stok di atas`}
              className="min-w-[28px] text-center px-2 py-0.5 rounded-full text-[10px] font-bold shadow-md text-white bg-aurum-accent"
            >
              {keepQty} Keep
            </div>
          )}
        </div>
      </div>

      <div className="px-2.5 pt-2 pb-1">
        <p className="font-display text-aurum-text text-lg text-center leading-tight break-all">
          {p.kode}
        </p>
        {sizeLabel && (
          <p className="font-body text-[10px] text-aurum-text-muted text-center leading-snug tracking-wide mt-1">
            {sizeLabel}
          </p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1 mx-1 mb-1.5 mt-1">
        {LOCS.map(({ key, label }) => {
          const val = (stok as Record<string, number | undefined>)[key] ?? 0;
          const neverHere = val === 0 && belumKePasar.includes(key);
          const color =
            val === 0 ? "text-aurum-danger" : val < 3 ? "text-aurum-warning" : "text-aurum-success";
          return (
            <div
              key={key}
              className="flex flex-col items-center py-2 rounded-xl bg-aurum-bg"
              title={
                neverHere ? `${p.kode} belum pernah dibawa ke ${getMarketLabel(key)}` : undefined
              }
            >
              <span
                className={`text-[11px] font-bold leading-none mb-1 ${
                  neverHere ? "text-aurum-warning" : "text-aurum-text-muted"
                }`}
              >
                {label}
              </span>
              <span
                className={`${val >= 1000 ? "text-base" : val >= 100 ? "text-xl" : "text-2xl"} font-black leading-tight tabular-nums ${color}`}
              >
                {val}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-auto" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onCopyWA}
          title="Kirim via WhatsApp"
          className={`w-full min-h-10 rounded-full flex items-center justify-center transition ${
            isCopied
              ? "bg-aurum-success-soft text-aurum-success "
              : "text-aurum-text-muted hover:text-aurum-success hover:bg-aurum-success-soft"
          }`}
        >
          {isCopied ? (
            <span className="text-sm font-semibold tracking-wide">✓ Terkirim</span>
          ) : (
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 fill-current"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
          )}
        </button>
      </div>
    </article>
  );
}
