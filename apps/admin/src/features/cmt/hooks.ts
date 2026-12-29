import { useMemo, useState } from "react";
import {
  useBatalKirimCmtJahitMutation,
  useCmtFullKirimQuery,
  useCmtJahitKirimQuery,
  useCmtKasbonQuery,
  useCmtSetoranFullQuery,
  useCmtVendorsQuery,
  useCreateCmtFullKirimMutation,
  useCreateCmtKasbonMutation,
  useCreateKirimCmtJahitMutation,
  useCreateSetoranFullMutation,
  useDeleteCmtFullKirimMutation,
  useDeleteCmtKasbonMutation,
  useGajiCmtFinalizedQuery,
  useSaveCmtVendorMutation,
  useSetorKirimCmtJahitMutation,
  useTandaiCmtJahitDibayarLangsungMutation,
  useUpdateHargaUpahKirimMutation,
  useUpdateKirimCmtJahitMutation,
  useUpdateQtyKirimCmtJahitMutation,
} from "./queries";
import type { CmtVendor, KirimGroup } from "./schema";
import {
  type CmtTab,
  calcKasbonOutstandingByVendor,
  calcTotalBersihKirim,
  findCmtVendor,
  groupKirimByNo,
  isKirimDibayar,
  nextUpahDariVendor,
  sortByDue,
  tabOfGroup,
} from "./utils";

export { usePilihPotongan } from "./usePilihPotongan";

export function useCmtJahitKirim() {
  const { data, isLoading } = useCmtJahitKirimQuery();
  return { rows: data ?? [], loading: isLoading };
}

export function useCreateKirimCmtJahit() {
  const { mutateAsync, isPending } = useCreateKirimCmtJahitMutation();
  return {
    createKirim: (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params),
    creating: isPending,
  };
}

export function useSetorKirimCmtJahit() {
  const { mutateAsync, isPending } = useSetorKirimCmtJahitMutation();
  return {
    setorKirim: (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params),
    submitting: isPending,
  };
}

export function useBatalKirimCmtJahit() {
  const { mutateAsync } = useBatalKirimCmtJahitMutation();
  return (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params);
}

export function useUpdateHargaUpahKirim() {
  const { mutateAsync, isPending } = useUpdateHargaUpahKirimMutation();
  return {
    updateHargaUpah: (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params),
    saving: isPending,
  };
}

export function useUpdateQtyKirimCmtJahit() {
  const { mutateAsync, isPending } = useUpdateQtyKirimCmtJahitMutation();
  return {
    updateQtyKirim: (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params),
    saving: isPending,
  };
}

export function useCmtSetoranFull() {
  const { data, isLoading } = useCmtSetoranFullQuery();
  return { rows: data ?? [], loading: isLoading };
}

export function useCreateSetoranFull() {
  const { mutateAsync, isPending } = useCreateSetoranFullMutation();
  return {
    createSetoranFull: (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params),
    creating: isPending,
  };
}

export function useCmtFullKirim() {
  const { data, isLoading } = useCmtFullKirimQuery();
  return { rows: data ?? [], loading: isLoading };
}

export function useCreateCmtFullKirim() {
  const { mutateAsync, isPending } = useCreateCmtFullKirimMutation();
  return {
    createKirimBahan: (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params),
    creating: isPending,
  };
}

export function useDeleteCmtFullKirim() {
  const { mutateAsync } = useDeleteCmtFullKirimMutation();
  return (id: string) => mutateAsync(id);
}

export function useCmtKasbon() {
  const { data, isLoading } = useCmtKasbonQuery();
  return { rows: data ?? [], loading: isLoading };
}

export function useCreateCmtKasbon() {
  const { mutateAsync, isPending } = useCreateCmtKasbonMutation();
  return {
    createKasbon: (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params),
    creating: isPending,
  };
}

export function useDeleteCmtKasbon() {
  const { mutateAsync } = useDeleteCmtKasbonMutation();
  return (id: string) => mutateAsync(id);
}

export function useTandaiCmtJahitDibayarLangsung() {
  const { mutateAsync, isPending } = useTandaiCmtJahitDibayarLangsungMutation();
  return {
    tandaiDibayar: (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params),
    submitting: isPending,
  };
}

export function useCmtVendors() {
  const { data, isLoading } = useCmtVendorsQuery();
  return { vendors: data ?? [], loading: isLoading };
}

export function useSaveCmtVendor() {
  const { mutateAsync, isPending } = useSaveCmtVendorMutation();
  return {
    saveVendor: (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params),
    saving: isPending,
  };
}

export function useUpdateKirimCmtJahit() {
  const { mutateAsync, isPending } = useUpdateKirimCmtJahitMutation();
  return {
    updateKirim: (params: Parameters<typeof mutateAsync>[0]) => mutateAsync(params),
    saving: isPending,
  };
}

export function useUpahVendor() {
  const [state, setState] = useState({ hargaUpah: "", otomatis: false });
  return {
    hargaUpah: state.hargaUpah,
    otomatis: state.otomatis,
    ubahUpah: (value: string) => setState({ hargaUpah: value, otomatis: false }),
    isiDariVendor: (vendor: CmtVendor | null | undefined) =>
      setState((prev) => nextUpahDariVendor(prev, vendor)),
  };
}

/** Every shipment with what the list and its page need to know about it. */
export function useShipments() {
  const { rows, loading } = useCmtJahitKirim();
  const { rows: kasbonRows } = useCmtKasbon();
  const { vendors } = useCmtVendors();
  const finalized = useGajiCmtFinalizedQuery().data;

  const shipments = useMemo(() => {
    const kasbon = calcKasbonOutstandingByVendor(kasbonRows);
    const ids = new Set(finalized ?? []);
    return groupKirimByNo(rows).map((group) => {
      const dibayar = isKirimDibayar(group, ids);
      const kasbonVendor = kasbon[group.namaVendor] ?? 0;
      return {
        group,
        dibayar,
        tab: tabOfGroup(group, dibayar),
        kasbon: kasbonVendor,
        lokasi: findCmtVendor(vendors, group.namaVendor)?.lokasi ?? null,
        money: calcTotalBersihKirim(group, kasbonVendor),
      };
    });
  }, [rows, kasbonRows, vendors, finalized]);

  const inTab = (tab: CmtTab) => {
    const list = shipments.filter((s) => s.tab === tab);
    if (tab !== "vendor") return list;
    const order = sortByDue(list.map((s) => s.group));
    return order.flatMap((g: KirimGroup) => list.find((s) => s.group === g) ?? []);
  };
  return { shipments, inTab, kasbonRows, loading };
}

export type Shipment = ReturnType<typeof useShipments>["shipments"][number];
