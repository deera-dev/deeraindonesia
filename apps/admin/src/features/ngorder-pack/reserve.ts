import type { KeepItem } from "@deera/shared/features/keep/utils";
import type { StokWarnaRow } from "@deera/shared/features/stok/schema";
import type { Transfer } from "@deera/shared/features/transfers/schema";

export interface Reservation {
  kode: string;
  size?: string | null;
  /** Null when no color was named. */
  warna?: string | null;
  qty: number;
}

export function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
  return groups;
}

export function keptPieces(items: KeepItem[]): Reservation[] {
  return items.flatMap((item): Reservation[] => {
    const { kode, size } = item;
    if (!kode) return [];
    if (Array.isArray(item.warna) && item.warna.length > 0) {
      return item.warna.map((w) => ({ kode, size, warna: w.nama, qty: Number(w.qty) || 0 }));
    }
    const warna = typeof item.warna === "string" ? item.warna : null;
    return [{ kode, size, warna, qty: Number(item.qty) || 0 }];
  });
}

export function waitingPieces(pending: Transfer[]): Reservation[] {
  return pending
    .filter((t) => t.from_location === "gudang")
    .flatMap((t) => t.items ?? [])
    .map(({ kode, size, warna, qty, aggregate }) => ({
      kode,
      size,
      warna: aggregate ? null : warna,
      qty,
    }));
}

/** Gudang rows with only what may still leave. */
export function freeRows(gudang: StokWarnaRow[], reserved: Reservation[]): StokWarnaRow[] {
  const rows = gudang.map((r) => ({ ...r }));
  const byKode = groupBy(rows, (r) => r.kode);
  const ordered = [...reserved].sort((a, b) => Number(!a.warna) - Number(!b.warna));
  for (const { kode, size, warna, qty } of ordered) {
    let rest = qty;
    const usable = (byKode.get(kode) ?? [])
      .filter((r) => (!size || r.size === size) && (!warna || r.warna === warna))
      .sort((a, b) => b.gudang - a.gudang);
    for (const row of usable) {
      const take = Math.max(0, Math.min(rest, row.gudang));
      row.gudang -= take;
      rest -= take;
    }
  }
  return rows.filter((r) => r.gudang > 0);
}
