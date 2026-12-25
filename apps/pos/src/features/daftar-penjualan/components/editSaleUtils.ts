import { LOCATIONS } from "@deera/shared/lib/marketDay";
import { getStokAllLocations } from "../../../shared/lib/salesUtils";
import type { PosLocation, PosProduct, StokBreakdown, WarnaQty } from "../../../shared/types";

export interface EditItem {
  kode: string;
  nama?: string;
  size: string;
  harga: number;
  qty?: number | null;
  hpp?: number;
  warna?: WarnaQty[] | null;
  breakdown?: StokBreakdown[];
  [key: string]: unknown;
}

export type PendingRemove =
  | { kind: "item"; idx: number; label: string }
  | { kind: "warna"; itemIdx: number; warnaName: string; label: string };

export interface AddItemSpec {
  product: PosProduct;
  size: string;
  harga: number;
  qty: number;
  warnaQty: Record<string, number>;
}

export function effectiveQty(item: EditItem) {
  return Array.isArray(item.warna)
    ? item.warna.reduce((s, w) => s + (w.qty ?? 0), 0)
    : (item.qty ?? 0);
}

export function breakdownOf(
  breakdown: StokBreakdown[] | undefined,
  qty: number | null | undefined,
  saleLocation: PosLocation,
): StokBreakdown[] {
  return Array.isArray(breakdown) && breakdown.length > 0
    ? breakdown
    : [{ location: saleLocation, qty: qty ?? 0 }];
}

export function setBreakdownLocQty(breakdown: StokBreakdown[], loc: string, newQty: number) {
  const map: Record<string, number> = {};
  for (const b of breakdown) map[b.location] = b.qty;
  if (newQty > 0) map[loc] = newQty;
  else delete map[loc];
  return Object.entries(map).map(([location, qty]) => ({ location, qty }));
}

function addAtSaleLocation(
  breakdown: StokBreakdown[] | undefined,
  qty: number | null | undefined,
  added: number,
  saleLocation: PosLocation,
) {
  const prev = breakdownOf(breakdown, qty, saleLocation);
  const atSale = prev.find((b) => b.location === saleLocation)?.qty ?? 0;
  return setBreakdownLocQty(prev, saleLocation, atSale + added);
}

export function addItemToList(
  prev: EditItem[],
  { product: p, size, harga, qty, warnaQty }: AddItemSpec,
  saleLocation: PosLocation,
): EditItem[] {
  const isWarnaProduct = Array.isArray(p.warna) && p.warna.length > 0;

  if (isWarnaProduct) {
    const chosen = Object.entries(warnaQty).filter(([, q]) => q > 0);
    if (chosen.length === 0) return prev;
    const idx = prev.findIndex(
      (i) => i.kode === p.kode && i.size === size && Array.isArray(i.warna),
    );
    if (idx >= 0) {
      const nextWarna = [...(prev[idx]!.warna as WarnaQty[])];
      for (const [nama, q] of chosen) {
        const wIdx = nextWarna.findIndex((w) => w.nama === nama);
        if (wIdx >= 0) {
          const prevWarna = nextWarna[wIdx]!;
          nextWarna[wIdx] = {
            ...prevWarna,
            qty: prevWarna.qty + q,
            breakdown: addAtSaleLocation(prevWarna.breakdown, prevWarna.qty, q, saleLocation),
          };
        } else {
          nextWarna.push({ nama, qty: q, breakdown: [{ location: saleLocation, qty: q }] });
        }
      }
      return prev.map((i, ii) => (ii === idx ? { ...i, warna: nextWarna } : i));
    }
    return [
      ...prev,
      {
        kode: p.kode,
        nama: p.nama,
        size,
        harga,
        warna: chosen.map(([nama, q]) => ({
          nama,
          qty: q,
          breakdown: [{ location: saleLocation, qty: q }],
        })),
        hpp: p.hpp ?? 0,
      },
    ];
  }

  const idx = prev.findIndex(
    (i) => i.kode === p.kode && i.size === size && !Array.isArray(i.warna),
  );
  if (idx >= 0) {
    const existing = prev[idx]!;
    return prev.map((i, ii) =>
      ii === idx
        ? {
            ...i,
            qty: (existing.qty as number) + qty,
            breakdown: addAtSaleLocation(existing.breakdown, existing.qty, qty, saleLocation),
          }
        : i,
    );
  }
  return [
    ...prev,
    {
      kode: p.kode,
      nama: p.nama,
      size,
      harga,
      qty,
      hpp: p.hpp ?? 0,
      breakdown: [{ location: saleLocation, qty }],
    },
  ];
}

function originalBreakdown(
  originalItems: EditItem[],
  kode: string,
  size: string,
  warnaName: string,
  saleLocation: PosLocation,
) {
  const orig = originalItems.find((i) => {
    if (i.kode !== kode || i.size !== size) return false;
    return warnaName === "_" ? !Array.isArray(i.warna) : Array.isArray(i.warna);
  });
  if (!orig) return [];
  if (warnaName === "_") return breakdownOf(orig.breakdown, orig.qty, saleLocation);
  const w = (orig.warna ?? []).find((x) => x.nama === warnaName);
  return w ? breakdownOf(w.breakdown, w.qty, saleLocation) : [];
}

export function maxQtyByLocation(
  product: PosProduct | undefined,
  originalItems: EditItem[],
  kode: string,
  size: string,
  warnaName: string,
  saleLocation: PosLocation,
): Record<string, number> {
  const max: Record<string, number> = {};
  if (!product) {
    for (const loc of LOCATIONS) max[loc] = Infinity;
    return max;
  }
  const stokByLoc = getStokAllLocations(product, size, warnaName);
  const already = originalBreakdown(originalItems, kode, size, warnaName, saleLocation);
  for (const loc of LOCATIONS) {
    max[loc] = (already.find((b) => b.location === loc)?.qty ?? 0) + (stokByLoc[loc] ?? 0);
  }
  return max;
}

export function withLocationQty(
  items: EditItem[],
  idx: number,
  warnaName: string | null,
  loc: string,
  newQty: number,
  saleLocation: PosLocation,
): EditItem[] | "remove" | null {
  const item = items[idx];
  if (!item) return null;
  if (warnaName === null) {
    if (item.warna) return null;
    const next = setBreakdownLocQty(
      breakdownOf(item.breakdown, item.qty, saleLocation),
      loc,
      newQty,
    );
    const total = next.reduce((s, b) => s + b.qty, 0);
    if (total <= 0) return "remove";
    return items.map((it, i) => (i === idx ? { ...it, qty: total, breakdown: next } : it));
  }
  if (!item.warna) return null;
  const w = item.warna.find((x) => x.nama === warnaName);
  if (!w) return null;
  const next = setBreakdownLocQty(breakdownOf(w.breakdown, w.qty, saleLocation), loc, newQty);
  const total = next.reduce((s, b) => s + b.qty, 0);
  if (total <= 0) return "remove";
  return items.map((it, i) =>
    i === idx
      ? {
          ...it,
          warna: (it.warna as WarnaQty[]).map((x) =>
            x.nama === warnaName ? { ...x, qty: total, breakdown: next } : x,
          ),
        }
      : it,
  );
}

export function withoutPending(
  items: EditItem[],
  pending: PendingRemove,
): EditItem[] | "last-item" {
  const idx = pending.kind === "item" ? pending.idx : pending.itemIdx;
  if (pending.kind === "warna") {
    const item = items[idx];
    if (!item || !item.warna) return items;
    const rest = item.warna.filter((w) => w.nama !== pending.warnaName);
    if (rest.length > 0) return items.map((it, i) => (i === idx ? { ...it, warna: rest } : it));
  }
  if (items.length === 1) return "last-item";
  return items.filter((_, i) => i !== idx);
}

export function pendingRemoveFor(
  items: EditItem[],
  idx: number,
  warnaName?: string,
): PendingRemove | null {
  const item = items[idx];
  if (!item) return null;
  const label = `${item.kode} — ${item.size}`;
  return warnaName === undefined
    ? { kind: "item", idx, label }
    : { kind: "warna", itemIdx: idx, warnaName, label: `${warnaName} (${label})` };
}
