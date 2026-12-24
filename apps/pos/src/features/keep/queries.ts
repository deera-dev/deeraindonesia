import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { StokAdjustment } from "../../shared/types";
import {
  cancelKeep,
  createKeepOrder,
  fetchKeepOrders,
  markKeepPaid,
  markKeepTerkirim,
  updateKeepOrder,
} from "./api";
import type { CreateKeepInput, KeepFields, KeepOrder } from "./schema";

export const keepKeys = { aktif: ["keep", "aktif"] as const };

export function useKeepOrdersQuery() {
  return useQuery({ queryKey: keepKeys.aktif, queryFn: fetchKeepOrders });
}

function useInvalidating<TVars>(mutationFn: (vars: TVars) => Promise<KeepOrder>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => qc.invalidateQueries({ queryKey: keepKeys.aktif }),
  });
}

export const useCreateKeepMutation = () => useInvalidating<CreateKeepInput>(createKeepOrder);
export const useUpdateKeepMutation = () =>
  useInvalidating(({ id, ...fields }: KeepFields & { id: string }) => updateKeepOrder(id, fields));
export const useMarkKeepPaidMutation = () => useInvalidating(markKeepPaid);
export const useCancelKeepMutation = () => useInvalidating(cancelKeep);
export const useMarkKeepTerkirimMutation = () =>
  useInvalidating(
    ({ id, stokAdjustments }: { id: string; stokAdjustments?: StokAdjustment[] | null }) =>
      markKeepTerkirim(id, { stokAdjustments }),
  );
