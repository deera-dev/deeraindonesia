import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelKeep,
  createKeepOrder,
  fetchKeepOrders,
  markKeepPaid,
  markKeepTerkirim,
  updateKeepOrder,
} from "./api";

export const keepKeys = { aktif: ["keep", "aktif"] };

export function useKeepOrdersQuery() {
  return useQuery({ queryKey: keepKeys.aktif, queryFn: fetchKeepOrders });
}

function useInvalidating(mutationFn) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => qc.invalidateQueries({ queryKey: keepKeys.aktif }),
  });
}

export const useCreateKeepMutation = () => useInvalidating(createKeepOrder);
export const useUpdateKeepMutation = () =>
  useInvalidating(({ id, ...fields }) => updateKeepOrder(id, fields));
export const useMarkKeepPaidMutation = () => useInvalidating(markKeepPaid);
export const useCancelKeepMutation = () => useInvalidating(cancelKeep);
export const useMarkKeepTerkirimMutation = () =>
  useInvalidating(({ id, stokAdjustments }) => markKeepTerkirim(id, { stokAdjustments }));
