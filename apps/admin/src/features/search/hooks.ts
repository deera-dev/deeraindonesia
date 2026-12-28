import { useProducts } from "@deera/shared/features/products/hooks";
import type { Product } from "@deera/shared/features/products/schema";
import {
  findProducts,
  type SearchItem,
  type SearchResults,
} from "@deera/shared/features/search/hooks";
import { useSearchRecordsQuery } from "@deera/shared/features/search/queries";
import { Package } from "lucide-react";
import { useMemo } from "react";
import { groupRecords } from "./records";

const MAX_PRODUCTS = 20;
const MAX_COLORS = 4;

function productItem(product: Product): SearchItem {
  const colors = product.warna.filter((w) => w !== "_");
  const more = colors.length > MAX_COLORS ? ` +${colors.length - MAX_COLORS}` : "";
  return {
    key: `product-${product.kode}`,
    title: product.kode,
    detail: [product.bahan, colors.slice(0, MAX_COLORS).join(", ") + more]
      .filter(Boolean)
      .join(" · "),
    badge: product.discontinued ? "Sold out" : null,
    image: product.image,
    Icon: Package,
    target: { page: "/stok/produk", open: product.kode },
  };
}

export function useAdminSearchResults(query: string, settledQuery: string): SearchResults {
  const { products } = useProducts();
  const found = useMemo(() => findProducts(products ?? [], query), [products, query]);
  const kodes = useMemo(
    () => findProducts(products ?? [], settledQuery).kodes,
    [products, settledQuery],
  );
  const records = useSearchRecordsQuery("admin", settledQuery, kodes);

  const productGroup = {
    key: "products",
    label: "Produk",
    items: found.products.slice(0, MAX_PRODUCTS).map(productItem),
  };
  const isStale = !records.data || settledQuery.length < 2;
  return {
    groups: [productGroup, ...(isStale ? [] : groupRecords(records.data.records))],
    loading: records.isFetching,
    failed: records.isError || (records.data?.failed.length ?? 0) > 0,
    isGuess: records.data?.isGuess && found.products.length === 0,
    retry: () => records.refetch(),
  };
}
