import {
  useKaryawanAktifQuery,
  useKaryawanAllQuery,
  useSaveKaryawanMutation,
  useToggleKaryawanAktifMutation,
} from "./queries";
import type { Karyawan, KaryawanPayload } from "./schema";

export function useKaryawanList(): { karyawan: Karyawan[]; loading: boolean } {
  const { data, isLoading } = useKaryawanAllQuery();
  return { karyawan: data ?? [], loading: isLoading };
}

export function useKaryawanAktif(): { karyawan: Karyawan[]; loading: boolean } {
  const { data, isLoading } = useKaryawanAktifQuery();
  return { karyawan: data ?? [], loading: isLoading };
}

export function useSaveKaryawan() {
  const { mutateAsync } = useSaveKaryawanMutation();
  return (payload: KaryawanPayload, editing?: Pick<Karyawan, "id"> | null) =>
    mutateAsync({ payload, editing });
}

export function useToggleKaryawanAktif() {
  const { mutateAsync } = useToggleKaryawanAktifMutation();
  return (karyawan: Pick<Karyawan, "id" | "aktif">) => mutateAsync(karyawan);
}
