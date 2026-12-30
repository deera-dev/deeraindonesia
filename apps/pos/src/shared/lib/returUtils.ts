import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import type { SaleItem } from "../types";
import { effectiveQty } from "./salesUtils";

export interface ReturSale {
  id?: string | number | null;
  client_ref?: string | null;
  supabase_id?: string | null;
  type?: string | null;
  date?: string | null;
  created_at?: string | null;
  pelanggan_id?: string | null;
  buyer_name?: string | null;
  location?: string | null;
  items?:
    | (SaleItem & { retur_dari?: string | null; return_group?: string; isRetur?: boolean })[]
    | null;
  total?: number | null;
  discount?: number | null;
}

export interface ReturInfo {
  count: number;
  pcs: number;
  total: number;
}

type Units = Map<string, number>;

function saleKeys(sale: ReturSale | null | undefined): string[] {
  return [
    sale?.client_ref,
    sale?.supabase_id,
    typeof sale?.id === "string" ? sale.id : null,
  ].filter((k): k is string => Boolean(k));
}

function primaryKey(sale: ReturSale | null | undefined): string | null {
  return saleKeys(sale)[0] ?? (sale?.id != null ? `local:${sale.id}` : null);
}

export function returRefOf(sale: ReturSale | null | undefined): string | null {
  return saleKeys(sale)[0] ?? null;
}

export function isSameSale(a: ReturSale, b: ReturSale): boolean {
  const keys = saleKeys(b);
  return saleKeys(a).some((k) => keys.includes(k)) || primaryKey(a) === primaryKey(b);
}

function returTarget(retur: ReturSale): string | null {
  for (const item of retur.items ?? []) {
    if (item?.retur_dari) return item.retur_dari;
  }
  return null;
}

function normName(name: string | null | undefined): string {
  return (name ?? "").trim().toLowerCase();
}

export function sameBuyer(a: ReturSale, b: ReturSale): boolean {
  if (a.pelanggan_id && b.pelanggan_id) return a.pelanggan_id === b.pelanggan_id;
  const na = normName(a.buyer_name);
  return na !== "" && na === normName(b.buyer_name);
}

function unitKey(
  kode: string | null | undefined,
  size: string | null | undefined,
  warna: string | null | undefined,
): string {
  return `${kode ?? ""}|${size ?? ""}|${warna ?? "_"}`;
}

function itemUnits(items: ReturSale["items"]): Units {
  const units: Units = new Map();
  for (const item of items ?? []) {
    if (item?.isRetur) continue;
    if (Array.isArray(item.warna) && item.warna.length > 0) {
      for (const w of item.warna) {
        const k = unitKey(item.kode, item.size, w.nama);
        units.set(k, (units.get(k) ?? 0) + (Number(w.qty) || 0));
      }
    } else {
      const k = unitKey(item.kode, item.size, "_");
      units.set(k, (units.get(k) ?? 0) + (Number(item.qty) || 0));
    }
  }
  return units;
}

function pricedUnits(sale: ReturSale): string {
  const units = (sale.items ?? []).flatMap((item) => {
    const rows =
      Array.isArray(item.warna) && item.warna.length > 0
        ? item.warna
        : [{ nama: "_", qty: item.qty }];
    return rows.map(
      (w) =>
        `${unitKey(item.kode, item.size, w.nama)}|${Number(item.harga) || 0}|${Number(w.qty) || 0}`,
    );
  });
  return units.sort().join("\n");
}

export function sameSaleContents(a: ReturSale, b: ReturSale): boolean {
  return (
    (Number(a.discount) || 0) === (Number(b.discount) || 0) && pricedUnits(a) === pricedUnits(b)
  );
}

function covers(remaining: Units, units: Units): boolean {
  for (const [k, q] of units) if ((remaining.get(k) ?? 0) < q) return false;
  return true;
}

function subtract(remaining: Units, units: Units): void {
  for (const [k, q] of units) remaining.set(k, Math.max(0, (remaining.get(k) ?? 0) - q));
}

function time(sale: ReturSale): number {
  const t = new Date(sale.created_at ?? sale.date ?? 0).getTime();
  return Number.isNaN(t) ? 0 : t;
}

export function uniqueSales<T extends ReturSale>(sales: T[]): T[] {
  const seen = new Set<string>();
  return sales.filter((s) => {
    const k = primaryKey(s);
    if (k && seen.has(k)) return false;
    if (k) seen.add(k);
    return true;
  });
}

/** Set when one return took items from several sales; every sale has its own row. */
export function returGroupOf(sale: ReturSale | null | undefined): string | null {
  return sale?.items?.find((item) => item.return_group)?.return_group ?? null;
}

/** The whole combined return on one slip, whichever of its rows was opened. */
export function joinReturGroup<T extends ReturSale>(retur: T, rows: T[]): T {
  const group = returGroupOf(retur);
  const parts = group ? uniqueSales(rows.filter((r) => returGroupOf(r) === group)) : [];
  if (parts.length < 2) return retur;
  const labels = LOCATION_LABELS as Record<string, string | undefined>;
  const places = new Set(parts.map((p) => labels[p.location ?? ""] ?? p.location));
  return {
    ...retur,
    location: [...places].join(", "),
    items: parts.flatMap((p) => p.items ?? []),
    total: parts.reduce((s, p) => s + (Number(p.total) || 0), 0),
  };
}

export function linkReturs<T extends ReturSale>(
  sales: T[] | null | undefined,
  extraReturs: T[] | null | undefined = [],
) {
  const all = uniqueSales([...(sales ?? []), ...(extraReturs ?? [])]);

  const candidates = all.filter((s) => s.type !== "retur");
  const remaining = new Map<T, Units>(candidates.map((s) => [s, itemUnits(s.items)]));
  const byKey = new Map<string, T>();
  for (const s of candidates) {
    for (const k of saleKeys(s)) byKey.set(k, s);
  }

  const retursBySale = new Map<string | null, T[]>();
  const originByRetur = new Map<string | null, T>();
  const returs = all.filter((s) => s.type === "retur").sort((a, b) => time(a) - time(b));

  for (const r of returs) {
    const units = itemUnits(r.items);
    const target = returTarget(r);
    let origin: T | null | undefined = target ? byKey.get(target) : null;
    if (!origin && !target) {
      origin = candidates
        .filter(
          (s) => sameBuyer(s, r) && time(s) <= time(r) && covers(remaining.get(s) as Units, units),
        )
        .sort((a, b) => time(b) - time(a))[0];
    }
    if (!origin) continue;
    subtract(remaining.get(origin) as Units, units);
    const pk = primaryKey(origin);
    retursBySale.set(pk, [...(retursBySale.get(pk) ?? []), r]);
    originByRetur.set(primaryKey(r), origin);
  }

  return {
    retursFor: (sale: ReturSale): T[] => retursBySale.get(primaryKey(sale)) ?? [],
    originOf: (retur: ReturSale): T | null => originByRetur.get(primaryKey(retur)) ?? null,
  };
}

export function applyReturs<T extends ReturSale>(
  sale: T,
  returs: ReturSale[] | null | undefined,
): T & { retur_info?: ReturInfo } {
  if (!sale || !returs?.length) return sale;
  const left: Units = new Map();
  for (const r of returs) {
    for (const [k, q] of itemUnits(r.items)) left.set(k, (left.get(k) ?? 0) + q);
  }
  const take = (k: string, have: number) => {
    const want = left.get(k) ?? 0;
    const cut = Math.min(want, have);
    if (cut > 0) left.set(k, want - cut);
    return have - cut;
  };

  let pcs = 0;
  const items: NonNullable<ReturSale["items"]> = [];
  for (const item of sale.items ?? []) {
    if (item?.isRetur) {
      items.push(item);
      continue;
    }
    if (Array.isArray(item.warna) && item.warna.length > 0) {
      const warna = item.warna
        .map((w) => {
          const qty = take(unitKey(item.kode, item.size, w.nama), Number(w.qty) || 0);
          pcs += (Number(w.qty) || 0) - qty;
          return { ...w, qty };
        })
        .filter((w) => w.qty > 0);
      if (warna.length > 0) items.push({ ...item, warna });
    } else {
      const before = Number(item.qty) || 0;
      const qty = take(unitKey(item.kode, item.size, "_"), before);
      pcs += before - qty;
      if (qty > 0) items.push({ ...item, qty });
    }
  }

  const returTotal = returs.reduce((s, r) => s + (Number(r.total) || 0), 0);
  const total = (Number(sale.total) || 0) - returTotal;
  let discount = sale.discount ?? 0;
  if (sale.type !== "tukar_tambah" && discount > 0) {
    const subtotal = items.reduce((s, item) => s + effectiveQty(item) * (item.harga ?? 0), 0);
    discount = Math.max(0, subtotal - total);
  }

  return {
    ...sale,
    items,
    total,
    discount,
    retur_info: { count: returs.length, pcs, total: returTotal },
  };
}

export function buildReturView<T extends ReturSale>(
  sales: T[] | null | undefined,
  extraReturs: T[] | null | undefined = [],
) {
  const links = linkReturs(sales, extraReturs);
  const viewOf = (sale: T): T & { retur_info?: ReturInfo } =>
    sale?.type === "retur" ? sale : applyReturs(sale, links.retursFor(sale));
  return {
    viewOf,
    strukOf: (sale: T): T & { retur_info?: ReturInfo } =>
      sale?.type === "retur"
        ? joinReturGroup(sale, [...(sales ?? []), ...(extraReturs ?? [])])
        : viewOf(sale),
    originOf: links.originOf,
  };
}
