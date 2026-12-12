import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  applyKasbonDeductionFromGajian,
  createOrAccumulateKasbon,
  deleteKasbon,
  fetchKasbonAll,
  getKasbonBelumLunasByKaryawanIds,
  payCicilan,
  updateKasbonJumlah,
  updateKasbonRiwayatItem,
} from "./api";
import type {
  CreateKasbonArgs,
  Kasbon,
  KasbonDeductionArgs,
  PayCicilanArgs,
  UpdateKasbonJumlahArgs,
  UpdateRiwayatItemArgs,
} from "./schema";

export const kasbonKeys = {
  all: ["kasbon", "all"],
  belumLunasByIds: (ids: string[] | null | undefined) => [
    "kasbon",
    "belum-lunas",
    [...(ids ?? [])].sort(),
  ],
};

export function useKasbonAllQuery() {
  return useQuery({
    queryKey: kasbonKeys.all,
    queryFn: fetchKasbonAll,
  });
}

export function useKasbonBelumLunasByKaryawanIdsQuery(ids: string[] | null | undefined) {
  return useQuery({
    queryKey: kasbonKeys.belumLunasByIds(ids),
    queryFn: () => getKasbonBelumLunasByKaryawanIds(ids),
    enabled: !!ids?.length,
  });
}

function invalidateKasbon(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ["kasbon"] });
}

export function useCreateOrAccumulateKasbonMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: CreateKasbonArgs) => createOrAccumulateKasbon(args),
    onSuccess: () => invalidateKasbon(queryClient),
  });
}

export function useUpdateKasbonJumlahMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: UpdateKasbonJumlahArgs) => updateKasbonJumlah(args),
    onSuccess: () => invalidateKasbon(queryClient),
  });
}

export function useDeleteKasbonMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteKasbon(id),
    onSuccess: () => invalidateKasbon(queryClient),
  });
}

export function usePayCicilanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: PayCicilanArgs) => payCicilan(args),
    onSuccess: () => invalidateKasbon(queryClient),
  });
}

export function useUpdateKasbonRiwayatItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: UpdateRiwayatItemArgs) => updateKasbonRiwayatItem(args),
    onSuccess: () => invalidateKasbon(queryClient),
  });
}

export function useApplyKasbonDeductionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      kasbonRow,
      jumlah,
      tanggal,
      keterangan,
    }: KasbonDeductionArgs & { kasbonRow: Pick<Kasbon, "id" | "sisa" | "cicilan"> }) =>
      applyKasbonDeductionFromGajian(kasbonRow, { jumlah, tanggal, keterangan }),
    onSuccess: () => invalidateKasbon(queryClient),
  });
}
