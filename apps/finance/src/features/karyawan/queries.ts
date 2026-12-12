import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchKaryawanAktif, fetchKaryawanAll, saveKaryawan, toggleKaryawanAktif } from "./api";
import type { Karyawan, KaryawanPayload } from "./schema";

export const karyawanKeys = {
  all: ["karyawan", "all"],
  aktif: ["karyawan", "aktif"],
};

export function useKaryawanAllQuery() {
  return useQuery({ queryKey: karyawanKeys.all, queryFn: fetchKaryawanAll });
}

export function useKaryawanAktifQuery() {
  return useQuery({ queryKey: karyawanKeys.aktif, queryFn: fetchKaryawanAktif });
}

function invalidateKaryawan(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: karyawanKeys.all });
  queryClient.invalidateQueries({ queryKey: karyawanKeys.aktif });
}

export function useSaveKaryawanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      payload,
      editing,
    }: {
      payload: KaryawanPayload;
      editing: Pick<Karyawan, "id"> | null | undefined;
    }) => saveKaryawan({ payload, editing }),
    onSuccess: () => invalidateKaryawan(queryClient),
  });
}

export function useToggleKaryawanAktifMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (karyawan: Pick<Karyawan, "id" | "aktif">) => toggleKaryawanAktif(karyawan),
    onSuccess: () => invalidateKaryawan(queryClient),
  });
}
