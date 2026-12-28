import type { FoundRecord, SearchItem } from "@deera/shared/features/search/hooks";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { HandCoins, Package, ReceiptText, User } from "lucide-react";
import type { LocalPelanggan, LocalSale } from "../../lib/db";
import type { SaleItem } from "../../shared/types";
import type { KeepOrder } from "../keep/schema";
import type { ProductWithStock } from "./api";

const LABELS: Record<string, string | undefined> = LOCATION_LABELS;
const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

function describeItems(items: SaleItem[] | null | undefined) {
  const kodes = [...new Set((items ?? []).map((i) => i.kode))];
  const more = kodes.length > 2 ? ` +${kodes.length - 2}` : "";
  return kodes.slice(0, 2).join(", ") + more;
}

export function productItem({ product, stock }: ProductWithStock): SearchItem {
  const places = Object.entries(stock)
    .filter(([, qty]) => qty > 0)
    .map(([location, qty]) => `${LABELS[location] ?? location} ${qty}`);
  return {
    key: `product-${product.kode}`,
    title: product.kode,
    detail: join(product.bahan, places.join(", ") || "Stok habis"),
    image: product.image,
    Icon: Package,
    target: { page: "/", q: product.kode },
  };
}

export function customerItem(customer: LocalPelanggan): SearchItem {
  return {
    key: `customer-${customer.id}`,
    title: customer.nama,
    detail: join(customer.no_hp, customer.alamat),
    Icon: User,
    target: { page: "/pelanggan", open: customer.id },
  };
}

export function keepItem(keep: KeepOrder): SearchItem {
  return {
    key: `keep-${keep.id}`,
    title: keep.buyer_name || "Tanpa nama",
    detail: join(fmtDate(keep.date), describeItems(keep.items)),
    badge: keep.status === "terkirim" ? "Terkirim" : "Belum dikirim",
    Icon: HandCoins,
    target: { page: "/penjualan", tab: "keep", open: keep.id },
  };
}

export const saleKey = (sale: LocalSale) => sale.supabase_id ?? `local-${sale.id}`;

function localSaleItem(sale: LocalSale): SearchItem {
  return {
    key: `sale-${saleKey(sale)}`,
    title: sale.buyer_name || "Tanpa nama",
    detail: join(
      fmtDate(sale.date),
      LABELS[sale.location] ?? sale.location,
      describeItems(sale.items),
    ),
    badge: sale.supabase_id ? null : "Belum terkirim",
    Icon: ReceiptText,
    target: { page: "/penjualan", date: sale.date, open: saleKey(sale) },
  };
}

function serverSaleItem(record: FoundRecord): SearchItem {
  return {
    key: `sale-${record.id}`,
    title: record.title,
    detail: join(record.date && fmtDate(record.date), record.detail),
    Icon: ReceiptText,
    target: { page: "/penjualan", date: record.date ?? undefined, open: record.id },
  };
}

export function saleItems(local: LocalSale[], server: FoundRecord[]): SearchItem[] {
  const items = new Map<string, SearchItem>();
  for (const item of [...local.map(localSaleItem), ...server.map(serverSaleItem)]) {
    if (!items.has(item.key)) items.set(item.key, item);
  }
  return [...items.values()].sort((a, b) =>
    (b.target?.date ?? "").localeCompare(a.target?.date ?? ""),
  );
}
