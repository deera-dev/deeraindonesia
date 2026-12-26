import type { BiayaMap } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo } from "react";
import type { BiayaPasarPayload } from "./api";
import { useBepSourcesQuery, useSaveBiayaPasarMutation } from "./queries";

export function useBepData() {
  const { data, isLoading, error } = useBepSourcesQuery();
  return useMemo(() => {
    const biayaMap: BiayaMap = {};
    for (const r of data?.biayaRows ?? []) biayaMap[r.lokasi as string] = r;
    const validHpp = (data?.hppTotals ?? []).filter((t) => t > 0);
    return {
      loading: isLoading,
      loadError: error ? friendlyError("memuat data BEP", error) : null,
      biayaMap,
      salesRows: data?.salesRows ?? [],
      utangRows: data?.utangRows ?? [],
      hppRataRata: validHpp.length > 0 ? validHpp.reduce((s, t) => s + t, 0) / validHpp.length : 0,
    };
  }, [data, isLoading, error]);
}

export function useSaveBiayaPasar() {
  const { mutateAsync } = useSaveBiayaPasarMutation();
  return (payloads: BiayaPasarPayload[]) => mutateAsync(payloads);
}
