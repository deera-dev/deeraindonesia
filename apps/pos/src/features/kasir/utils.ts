import { LOCATIONS } from "@deera/shared/lib/marketDay";
import {
  allocateAcrossLocations,
  getCombinedStok,
  getCombinedStokVariant,
  getEffectiveStokWarna,
  getStokAllLocations,
  getTotalStokVariant,
} from "../../shared/lib/salesUtils";
import type {
  PosLocation,
  PosProduct,
  ProductVariant,
  StokBreakdown,
  WarnaQty,
} from "../../shared/types";
import type { CartItem, LocationQtyMap, SizeDraft } from "./schema";

export interface StokScope {
  location: PosLocation;
  gabungan: boolean;
}

export const lineKey = (kode: string, size: string) => `${kode}-${size}`;

export function breakdownArrToMap(breakdown: StokBreakdown[] | null | undefined): LocationQtyMap {
  if (!Array.isArray(breakdown)) return {};
  return breakdown.reduce<LocationQtyMap>((acc, b) => {
    acc[b.location] = b.qty;
    return acc;
  }, {});
}

export function lineDraft(item: CartItem | undefined): SizeDraft {
  const draft: SizeDraft = { warna: {}, breakdown: {} };
  for (const w of item?.warna ?? []) {
    draft.warna[w.nama] = w.qty;
    if (Array.isArray(w.breakdown) && w.breakdown.length > 0) {
      draft.breakdown[w.nama] = breakdownArrToMap(w.breakdown);
    }
  }
  return draft;
}

export const draftQty = (draft: SizeDraft | undefined) =>
  Object.values(draft?.warna ?? {}).reduce((s, q) => s + q, 0);

export function sameDraft(a: SizeDraft, b: SizeDraft, gabungan: boolean): boolean {
  const names = new Set([...Object.keys(a.warna), ...Object.keys(b.warna)]);
  return [...names].every(
    (w) =>
      (a.warna[w] ?? 0) === (b.warna[w] ?? 0) &&
      (!gabungan ||
        LOCATIONS.every((l) => (a.breakdown[w]?.[l] ?? 0) === (b.breakdown[w]?.[l] ?? 0))),
  );
}

export function draftToWarna(draft: SizeDraft, { location, gabungan }: StokScope): WarnaQty[] {
  return Object.entries(draft.warna)
    .filter(([, q]) => q > 0)
    .map(([nama, qty]) => ({
      nama,
      qty,
      breakdown: gabungan
        ? LOCATIONS.map((loc) => ({
            location: loc,
            qty: draft.breakdown[nama]?.[loc] ?? 0,
          })).filter((b) => b.qty > 0)
        : [{ location, qty }],
    }));
}

/** One seri: one more of every color of a size, skipping colors that ran out. */
export function nextSeri(
  product: PosProduct,
  size: string,
  draft: SizeDraft,
  { location, gabungan }: StokScope,
): SizeDraft {
  const warna = { ...draft.warna };
  const breakdown = { ...draft.breakdown };
  for (const w of product.warna ?? []) {
    const current = draft.warna[w] ?? 0;
    if (!gabungan) {
      const stok = getEffectiveStokWarna(product, size, w, location, warna);
      if (stok > 0) warna[w] = Math.min(stok, current + 1);
      continue;
    }
    if (getCombinedStok(product, size, w) <= 0) continue;
    const allocated = allocateAcrossLocations({
      stokByLoc: getStokAllLocations(product, size, w),
      primaryLocation: location,
      currentBreakdown: LOCATIONS.filter((loc) => (draft.breakdown[w]?.[loc] ?? 0) > 0).map(
        (loc) => ({ location: loc, qty: draft.breakdown[w]?.[loc] ?? 0 }),
      ),
      want: current + 1,
    });
    const total = allocated.reduce((s, a) => s + a.qty, 0);
    if (total <= current) continue;
    warna[w] = total;
    breakdown[w] = LOCATIONS.reduce<LocationQtyMap>((acc, loc) => {
      acc[loc] = allocated.find((a) => a.location === loc)?.qty ?? 0;
      return acc;
    }, {});
  }
  return { warna, breakdown };
}

/** The line's colors after one more seri, or null when no color has stock left. */
export function addSeriToLine(
  product: PosProduct,
  size: string,
  line: CartItem | undefined,
  scope: StokScope,
): WarnaQty[] | null {
  const draft = lineDraft(line);
  const next = nextSeri(product, size, draft, scope);
  const raised = Object.keys(next.warna).filter(
    (w) => (next.warna[w] ?? 0) > (draft.warna[w] ?? 0),
  );
  if (!raised.length) return null;
  const added = draftToWarna(next, scope).filter((w) => raised.includes(w.nama));
  const kept = (line?.warna ?? []).map((w) => added.find((a) => a.nama === w.nama) ?? w);
  return [...kept, ...added.filter((a) => !kept.includes(a))];
}

export function availableVariants(product: PosProduct): ProductVariant[] {
  const known = product.variants ?? [];
  const sizes = new Set([...known.map((v) => v.size), ...Object.keys(product.stokByWarna ?? {})]);
  return [...sizes].map((size) => known.find((v) => v.size === size) ?? { size, harga: 0 });
}

export interface SizeInfo {
  variant: ProductVariant;
  stok: number;
  sellable: boolean;
  /** Colors a new seri would hold. */
  warnaAda: number;
  pcs: number;
  /** Complete seri already in the cart. */
  seri: number;
}

export function sizeInfos(product: PosProduct, cart: CartItem[], scope: StokScope): SizeInfo[] {
  return availableVariants(product).map((variant) => {
    const { size } = variant;
    const stok = scope.gabungan
      ? getCombinedStokVariant(product, size)
      : getTotalStokVariant(product, size, scope.location);
    const line = cart.find((i) => i.key === lineKey(product.kode, size));
    const inCart = lineDraft(line).warna;
    const oneSeri = Object.entries(
      nextSeri(product, size, { warna: {}, breakdown: {} }, scope).warna,
    ).filter(([, q]) => q > 0);
    return {
      variant,
      stok,
      sellable: stok > 0 && variant.harga > 0,
      warnaAda: oneSeri.length,
      pcs: line ? itemQty(line) : 0,
      seri: oneSeri.length ? Math.min(...oneSeri.map(([w]) => inCart[w] ?? 0)) : 0,
    };
  });
}

export function itemQty(item: CartItem): number {
  return Array.isArray(item.warna)
    ? item.warna.reduce((s, w) => s + (w.qty ?? 0), 0)
    : (item.qty ?? 0);
}

const titleCase = (s: string) =>
  s.toLowerCase().replace(/(^|[\s/-])\p{L}/gu, (c) => c.toUpperCase());

/** "2 seri, 8 warna" for complete seri, otherwise every color with its count. */
export function warnaSummary(warna: WarnaQty[], warnaTotal: number | undefined): string {
  const first = warna[0]?.qty ?? 0;
  if (warna.length > 1 && warna.length === warnaTotal && warna.every((w) => w.qty === first)) {
    return `${first} seri, ${warna.length} warna`;
  }
  return warna.map((w) => `${titleCase(w.nama)} ${w.qty}`).join(", ");
}
