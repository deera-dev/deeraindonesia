import { formatHarga } from "@deera/shared/lib/constants";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import type { LocalSale } from "../../lib/db";
import { effectiveQty } from "../../shared/lib/salesUtils";
import type { PosLocation, SaleChange, SaleItem, StokBreakdown } from "../../shared/types";

type SaleContents = Pick<
  LocalSale,
  "items" | "discount" | "total" | "buyer_name" | "buyer_hp" | "location"
>;

const NO_COLOR = "_";

function byLine(items: SaleItem[] | undefined) {
  const lines = new Map<string, SaleItem>();
  for (const item of items ?? []) {
    let key = `${item.kode}|${item.size ?? ""}`;
    while (lines.has(key)) key += "|";
    lines.set(key, item);
  }
  return lines;
}

function colorsOf(item: SaleItem) {
  const colors = new Map<string, { qty: number; breakdown?: StokBreakdown[] }>();
  if (Array.isArray(item.warna) && item.warna.length > 0) {
    for (const w of item.warna) {
      const qty = (colors.get(w.nama)?.qty ?? 0) + (w.qty ?? 0);
      colors.set(w.nama, { qty, breakdown: w.breakdown });
    }
  } else {
    colors.set(NO_COLOR, { qty: item.qty ?? 0, breakdown: item.breakdown });
  }
  return colors;
}

function sourcesOf(
  color: { qty: number; breakdown?: StokBreakdown[] },
  saleLocation: PosLocation,
): StokBreakdown[] {
  const sources = (color.breakdown ?? []).filter((b) => b.qty > 0);
  return sources.length > 0 ? sources : [{ location: saleLocation, qty: color.qty }];
}

function sameSources(a: StokBreakdown[], b: StokBreakdown[], compareQty: boolean) {
  const text = (list: StokBreakdown[]) =>
    list
      .map((x) => (compareQty ? `${x.location}:${x.qty}` : x.location))
      .sort()
      .join();
  return text(a) === text(b);
}

function itemChanges(before: SaleItem, after: SaleItem, saleLocation: PosLocation): SaleChange[] {
  const ref = { kode: after.kode, size: after.size };
  const changes: SaleChange[] = [];
  const oldColors = colorsOf(before);
  const newColors = colorsOf(after);
  for (const nama of new Set([...oldColors.keys(), ...newColors.keys()])) {
    const from = oldColors.get(nama) ?? { qty: 0 };
    const to = newColors.get(nama) ?? { qty: 0 };
    const line = nama === NO_COLOR ? ref : { ...ref, warna: nama };
    if (from.qty !== to.qty) changes.push({ type: "qty", ...line, from: from.qty, to: to.qty });
    if (from.qty > 0 && to.qty > 0) {
      const oldSources = sourcesOf(from, saleLocation);
      const newSources = sourcesOf(to, saleLocation);
      if (!sameSources(oldSources, newSources, from.qty === to.qty)) {
        changes.push({ type: "source", ...line, from: oldSources, to: newSources });
      }
    }
  }
  if ((before.harga ?? 0) !== (after.harga ?? 0)) {
    changes.push({ type: "price", ...ref, from: before.harga ?? 0, to: after.harga ?? 0 });
  }
  return changes;
}

/** What an edit changed, kept in sales.edit_history. */
export function saleChanges(before: SaleContents, after: SaleContents): SaleChange[] {
  const changes: SaleChange[] = [];
  const oldLines = byLine(before.items);
  const newLines = byLine(after.items);
  for (const [key, item] of oldLines) {
    const next = newLines.get(key);
    if (next) changes.push(...itemChanges(item, next, before.location));
    else changes.push(wholeItem("item_removed", item));
  }
  for (const [key, item] of newLines) {
    if (!oldLines.has(key)) changes.push(wholeItem("item_added", item));
  }
  for (const type of ["discount", "total"] as const) {
    const from = before[type] ?? 0;
    const to = after[type] ?? 0;
    if (from !== to) changes.push({ type, from, to });
  }
  for (const type of ["buyer_name", "buyer_hp"] as const) {
    const from = before[type] || null;
    const to = after[type] || null;
    if (from !== to) changes.push({ type, from, to });
  }
  return changes;
}

function wholeItem(type: "item_added" | "item_removed", item: SaleItem): SaleChange {
  return {
    type,
    kode: item.kode,
    size: item.size,
    qty: effectiveQty(item),
    harga: item.harga ?? 0,
  };
}

const rupiah = (n: number) => `Rp ${formatHarga(n) || "0"}`;

function sourceText(sources: StokBreakdown[]) {
  const labels = LOCATION_LABELS as Record<string, string | undefined>;
  return sources.map((s) => `${labels[s.location] ?? s.location} ${s.qty}`).join(", ");
}

const nameOf = (c: { kode: string; size?: string; warna?: string }) =>
  [c.kode, c.size, c.warna].filter(Boolean).join(" ");

export function saleChangeText(change: SaleChange): string {
  switch (change.type) {
    case "item_added":
      return `Tambah ${nameOf(change)}: ${change.qty} pcs × ${rupiah(change.harga)}`;
    case "item_removed":
      return `Hapus ${nameOf(change)}: ${change.qty} pcs × ${rupiah(change.harga)}`;
    case "qty":
      return `${nameOf(change)}: ${change.from} jadi ${change.to} pcs`;
    case "price":
      return `${nameOf(change)}: ${rupiah(change.from)} jadi ${rupiah(change.to)}`;
    case "source":
      return `${nameOf(change)} ambil dari ${sourceText(change.from)} jadi ${sourceText(change.to)}`;
    case "discount":
      return `Diskon: ${rupiah(change.from)} jadi ${rupiah(change.to)}`;
    case "total":
      return `Total: ${rupiah(change.from)} jadi ${rupiah(change.to)}`;
    case "buyer_name":
      return `Pembeli: ${change.from ?? "kosong"} jadi ${change.to ?? "kosong"}`;
    case "buyer_hp":
      return `No HP: ${change.from ?? "kosong"} jadi ${change.to ?? "kosong"}`;
  }
}
