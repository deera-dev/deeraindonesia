import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchProducts, fetchPublicProducts } from "./api";

export const productKeys = {
  all: ["products"],
  public: ["products", "public"],
};

export function useProductsQuery() {
  return useQuery({
    queryKey: productKeys.all,
    queryFn: fetchProducts,
  });
}

export function usePublicProductsQuery() {
  return useQuery({
    queryKey: productKeys.public,
    queryFn: fetchPublicProducts,
  });
}

export function useInvalidateProducts() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: productKeys.all });
}
