import type { SaleItem } from "../../shared/types";
import type { CartItem } from "../kasir/schema";
import type { KeepOrder, KeepStruk } from "./schema";

export function localDateStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fmtKeepTanggal(ymd: string | null | undefined): string {
  const [y, m, d] = (ymd ?? "").split("-").map(Number);
  if (!y) return "";
  return new Date(y, Number(m) - 1, d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

export function keepPcs(items: SaleItem[] | null | undefined): number {
  return (items ?? []).reduce((sum, item) => {
    if (Array.isArray(item.warna) && item.warna.length > 0) {
      return sum + item.warna.reduce((s, w) => s + (Number(w.qty) || 0), 0);
    }
    return sum + (Number(item.qty) || 0);
  }, 0);
}

export function buildKeepStruk(
  keep: KeepOrder,
  {
    paid = false,
    now = new Date(),
    cashierName,
  }: { paid?: boolean; now?: Date; cashierName?: string | null } = {},
): KeepStruk {
  return {
    date: paid ? localDateStr(now) : keep.date,
    created_at: paid ? now.toISOString() : keep.created_at,
    type: "sale",
    location: keep.location,
    buyer_name: keep.buyer_name || null,
    buyer_hp: keep.buyer_hp || null,
    created_by_name: cashierName ?? keep.created_by_name ?? null,
    items: keep.items ?? [],
    discount: keep.discount ?? 0,
    total: keep.total ?? 0,
    ...(paid ? {} : { belum_lunas: true as const }),
  };
}

export function keepToCartItems(
  items: SaleItem[] | null | undefined,
  products: { kode: string; image?: string | null }[] = [],
): CartItem[] {
  return (items ?? []).map((item) => {
    const product = products.find((p) => p.kode === item.kode);
    return {
      ...item,
      key: `${item.kode}-${item.size}`,
      image: product?.image ?? null,
    } as CartItem;
  });
}

export function keepUsesOtherLocations(
  keep: Pick<KeepOrder, "items" | "location"> | null | undefined,
): boolean {
  return (keep?.items ?? []).some((item) => {
    const breakdowns = Array.isArray(item.warna)
      ? item.warna.flatMap((w) => w.breakdown ?? [])
      : (item.breakdown ?? []);
    return breakdowns.some((b) => b.location && b.location !== keep?.location);
  });
}

export interface KeepGroup {
  key: "belum-dikirim" | "menunggu-bayar";
  label: string;
  keeps: KeepOrder[];
}

/** Keeps per stage, the longest waiting first. */
export function groupKeeps(keeps: KeepOrder[]): KeepGroup[] {
  const oldestFirst = [...keeps].sort((a, b) =>
    (a.created_at ?? a.date ?? "").localeCompare(b.created_at ?? b.date ?? ""),
  );
  const groups: KeepGroup[] = [
    {
      key: "belum-dikirim",
      label: "Belum dikirim",
      keeps: oldestFirst.filter((k) => k.status !== "terkirim"),
    },
    {
      key: "menunggu-bayar",
      label: "Menunggu bayar",
      keeps: oldestFirst.filter((k) => k.status === "terkirim"),
    },
  ];
  return groups.filter((g) => g.keeps.length > 0);
}
