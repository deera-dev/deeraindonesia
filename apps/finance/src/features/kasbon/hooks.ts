import {
  useCreateOrAccumulateKasbonMutation,
  useDeleteKasbonMutation,
  useKasbonAllQuery,
  useKasbonBelumLunasByKaryawanIdsQuery,
  usePayCicilanMutation,
  useUpdateKasbonJumlahMutation,
  useUpdateKasbonRiwayatItemMutation,
} from "./queries";
import type {
  CreateKasbonArgs,
  Kasbon,
  KasbonBelumLunas,
  PayCicilanArgs,
  UpdateKasbonJumlahArgs,
  UpdateRiwayatItemArgs,
} from "./schema";

export function useKasbonList(): { rows: Kasbon[]; loading: boolean; loadError: string | null } {
  const { data, isLoading, error } = useKasbonAllQuery();
  return { rows: data ?? [], loading: isLoading, loadError: error?.message ?? null };
}

export function useKasbonBelumLunasByKaryawanIds(ids: string[] | null | undefined): {
  kasbon: KasbonBelumLunas[];
  loading: boolean;
  /** Could not be loaded, so an empty list says nothing. */
  failed: boolean;
} {
  const { data, isError } = useKasbonBelumLunasByKaryawanIdsQuery(ids);
  const unknown = !!ids?.length && data === undefined;
  return { kasbon: data ?? [], loading: unknown && !isError, failed: unknown && isError };
}

export function useCreateOrAccumulateKasbon() {
  const { mutateAsync } = useCreateOrAccumulateKasbonMutation();
  return (args: CreateKasbonArgs) => mutateAsync(args);
}

export function useUpdateKasbonJumlah() {
  const { mutateAsync } = useUpdateKasbonJumlahMutation();
  return (args: UpdateKasbonJumlahArgs) => mutateAsync(args);
}

export function useDeleteKasbon() {
  const { mutateAsync } = useDeleteKasbonMutation();
  return (id: string) => mutateAsync(id);
}

export function usePayCicilan() {
  const { mutateAsync } = usePayCicilanMutation();
  return (args: PayCicilanArgs) => mutateAsync(args);
}

export function useUpdateKasbonRiwayatItem() {
  const { mutateAsync } = useUpdateKasbonRiwayatItemMutation();
  return (args: UpdateRiwayatItemArgs) => mutateAsync(args);
}
