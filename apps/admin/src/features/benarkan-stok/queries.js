import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import { fetchBenarkanStokData, applyBenarkanStokMassal } from "./api";

export const benarkanStokKeys = { all: ["benarkan-stok"] };

export function useBenarkanStokDataQuery() {
  return useQuery({
    queryKey: benarkanStokKeys.all,
    queryFn: fetchBenarkanStokData,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
}

export function useApplyBenarkanStokMassalMutation() {
  const queryClient = useQueryClient();
  const invalidateProducts = useInvalidateProducts();
  return useMutation({
    mutationFn: ({ items, onProgress, hanyaGudang }) => applyBenarkanStokMassal(items, onProgress, { hanyaGudang }),
    onSettled: () => {
      invalidateProducts();
      queryClient.invalidateQueries({ queryKey: benarkanStokKeys.all });
      queryClient.invalidateQueries({ queryKey: ["produk"] });
      queryClient.invalidateQueries({ queryKey: ["stok-opname"] });
    },
  });
}
