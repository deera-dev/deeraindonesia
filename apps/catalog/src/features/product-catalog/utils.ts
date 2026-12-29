import type { TileBadge } from "../../shared/components/ProductTile";
import type { Product } from "../../shared/products/schema";
import type { CatalogStatus } from "./store";

export function isBaru(createdAt: string | null | undefined, days = 14): boolean {
  if (!createdAt) return false;
  const created = new Date(createdAt).getTime();
  if (Number.isNaN(created)) return false;
  const diffMs = Date.now() - created;
  return diffMs >= 0 && diffMs <= days * 24 * 60 * 60 * 1000;
}

export function filterProducts(products: Product[] | null | undefined, query: string): Product[] {
  const q = (query ?? "").trim().toLowerCase();
  if (!q) return [];
  return (products ?? []).filter((p) => {
    const kode = (p.kode ?? "").toLowerCase();
    const bahan = (p.bahan ?? "").toLowerCase();
    return kode.includes(q) || bahan.includes(q);
  });
}

export function sortCatalogProducts(products: Product[] | null | undefined): Product[] {
  return [...(products ?? [])]
    .filter((p) => !!p.image)
    .sort((a, b) => {
      const d = (b.created_at ?? "").localeCompare(a.created_at ?? "");
      if (d !== 0) return d;
      return a.kode.localeCompare(b.kode, "id", { numeric: true });
    });
}

export interface FilterOptions {
  bahanList: string[];
  ukuranList: string[];
}

export function getFilterOptions(products: Product[] | null | undefined): FilterOptions {
  const bahanSet = new Set<string>();
  const ukuranSet = new Set<string>();
  for (const p of products ?? []) {
    if (p.bahan) bahanSet.add(p.bahan);
    for (const v of p.variants ?? []) {
      if (v.size) ukuranSet.add(v.size);
    }
  }
  return {
    bahanList: [...bahanSet].sort((a, b) => a.localeCompare(b)),
    ukuranList: [...ukuranSet].sort((a, b) => a.localeCompare(b)),
  };
}

export interface FilterAttributes {
  bahan?: string | null;
  ukuran?: string | null;
}

export function filterByAttributes(
  products: Product[] | null | undefined,
  { bahan, ukuran }: FilterAttributes = {},
): Product[] {
  if (!bahan && !ukuran) return products ?? [];
  return (products ?? []).filter((p) => {
    const matchBahan = !bahan || p.bahan === bahan;
    const matchUkuran = !ukuran || (p.variants ?? []).some((v) => v.size === ukuran);
    return matchBahan && matchUkuran;
  });
}

export function filterByStatus(
  products: Product[],
  status: CatalogStatus | null,
  { baru, terlaris }: { baru: Set<string>; terlaris: Map<string, string> },
): Product[] {
  if (!status) return products;
  return products.filter((p) => (status === "baru" ? baru : terlaris).has(p.kode));
}

const PERIODE_PRIORITY = ["7d", "30d", "90d", "all"];

export function pickBestPeriode(
  a: string | null | undefined,
  b: string | null | undefined,
): string | null | undefined {
  if (!a) return b;
  if (!b) return a;
  return PERIODE_PRIORITY.indexOf(a) <= PERIODE_PRIORITY.indexOf(b) ? a : b;
}

export const TERLARIS_LABELS: Record<string, string> = {
  "7d": "Terlaris 7 Hari",
  "30d": "Terlaris 30 Hari",
  "90d": "Terlaris 3 Bulan",
  all: "Terlaris",
};

export { GROSIR_POINTS, GROSIR_STEPS } from "../../shared/lib/wholesale";

export function countSeriWarna(product: { warna?: string[] | null } | null | undefined): number {
  return (product?.warna ?? []).filter((w) => w && w !== "_").length;
}

/** One short line for a photo tile, e.g. "5 warna, Midi dan Gamis". */
export function tileMeta(product: Pick<Product, "warna" | "variants">): string {
  const warna = countSeriWarna(product);
  const sizes = [...new Set((product.variants ?? []).map((v) => v.size).filter(Boolean))];
  const sizeText = sizes.length > 2 ? `${sizes.length} ukuran` : sizes.join(" dan ");
  return [warna > 0 && `${warna} warna`, sizeText].filter(Boolean).join(", ");
}

/** A tile has room for one label, so the one that matters most wins. */
export function tileBadge(status: {
  soldOut: boolean;
  terlaris: boolean;
  baru: boolean;
  limited: boolean;
}): TileBadge | null {
  if (status.soldOut) return { text: "Habis", tone: "danger" };
  if (status.terlaris) return { text: "Terlaris", tone: "lime" };
  if (status.baru) return { text: "Baru", tone: "lime" };
  if (status.limited) return { text: "Stok terbatas", tone: "danger" };
  return null;
}
