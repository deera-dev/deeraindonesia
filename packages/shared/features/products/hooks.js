import { useProductsQuery, usePublicProductsQuery, useInvalidateProducts } from "./queries";

export { useInvalidateProducts };

export function useProducts() {
  const { data, isLoading, error } = useProductsQuery();
  return { products: data ?? null, loading: isLoading, error };
}

export function useProduct(kode) {
  const { products, loading, error } = useProducts();
  const product = products?.find((p) => p.kode === kode) ?? null;
  return { product, loading, error };
}

export function usePublicProducts() {
  const { data, isLoading, error } = usePublicProductsQuery();
  return { products: data ?? null, loading: isLoading, error };
}

export function usePublicProduct(kode) {
  const { products, loading, error } = usePublicProducts();
  const product = products?.find((p) => p.kode === kode) ?? null;
  return { product, loading, error };
}
