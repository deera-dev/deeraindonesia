import type { LocalSale } from "../../lib/db";
import { effectiveQty } from "../../shared/lib/salesUtils";
import type { SaleItem, WarnaQty } from "../../shared/types";
import { newClientRef, type ReturPart } from "../penjualan";

export type ReturWarna = WarnaQty & { returQty: number };

export interface ReturItem {
  kode: string;
  size?: string;
  harga?: number;
  qty?: number | null;
  warna?: ReturWarna[] | null;
  returQty?: number;
  [key: string]: unknown;
}

/** What is being returned from one sale. */
export interface ReturDraft {
  sale: LocalSale;
  clientRef: string;
  items: ReturItem[];
}

const subtotalOf = (items: SaleItem[]) =>
  items.reduce((s, item) => s + effectiveQty(item) * (item.harga ?? 0), 0);

const pcsOf = (items: SaleItem[]) => items.reduce((s, item) => s + effectiveQty(item), 0);

export function startRetur(sale: LocalSale): ReturDraft {
  const items = sale.items ?? [];
  const pre = pcsOf(items) === 1 ? 1 : 0;
  return {
    sale,
    clientRef: newClientRef(),
    items: items.map(
      (item) =>
        ((item.warna?.length ?? 0) > 0
          ? {
              ...item,
              warna: (item.warna as WarnaQty[]).map((w) => ({
                ...w,
                returQty: Math.min(pre, w.qty),
              })),
            }
          : { ...item, returQty: Math.min(pre, item.qty ?? 0) }) as ReturItem,
    ),
  };
}

function clamp(val: number, max: number) {
  return Math.max(0, Math.min(max, Number(val) || 0));
}

const changeItem = (draft: ReturDraft, idx: number, change: (item: ReturItem) => ReturItem) => ({
  ...draft,
  items: draft.items.map((item, i) => (i === idx ? change(item) : item)),
});

export function withQty(draft: ReturDraft, idx: number, qty: number): ReturDraft {
  return changeItem(draft, idx, (item) => ({ ...item, returQty: clamp(qty, item.qty ?? 0) }));
}

export function withWarnaQty(
  draft: ReturDraft,
  idx: number,
  warnaIdx: number,
  qty: number,
): ReturDraft {
  return changeItem(draft, idx, (item) => ({
    ...item,
    warna: item.warna?.map((w, j) => (j === warnaIdx ? { ...w, returQty: clamp(qty, w.qty) } : w)),
  }));
}

export function withAll(draft: ReturDraft, idx: number, all: boolean): ReturDraft {
  return changeItem(draft, idx, (item) =>
    item.warna
      ? { ...item, warna: item.warna.map((w) => ({ ...w, returQty: all ? w.qty : 0 })) }
      : { ...item, returQty: all ? (item.qty ?? 0) : 0 },
  );
}

/** Prices the returned pieces, each with its share of that sale's own discount taken off. */
export function returPartOf(draft: ReturDraft): ReturPart & { pcs: number; fullTotal: number } {
  const subtotal = subtotalOf(draft.sale.items ?? []);
  const discountRatio = subtotal > 0 ? Math.min(1, (draft.sale.discount ?? 0) / subtotal) : 0;

  const picked = draft.items.flatMap((item): SaleItem[] => {
    if (item.warna) {
      const warna = item.warna
        .filter((w) => w.returQty > 0)
        .map((w) => ({ nama: w.nama, qty: w.returQty }));
      return warna.length ? [{ ...item, warna }] : [];
    }
    return (item.returQty ?? 0) > 0 ? [{ ...item, qty: item.returQty }] : [];
  });
  const items = picked.map((item) => ({
    ...item,
    harga: Math.round((item.harga ?? 0) * (1 - discountRatio)),
  }));
  return {
    originalSale: draft.sale,
    clientRef: draft.clientRef,
    items,
    total: subtotalOf(items),
    fullTotal: subtotalOf(picked),
    pcs: pcsOf(items),
  };
}
