import { useMemo } from "react";
import { useApplyBenarkanStokMassalMutation, useBenarkanStokDataQuery } from "./queries";
import { buildBenarkanStokList } from "./utils";

const KOSONG = { perluDibenarkan: [], perluDicek: [] };

export function useBenarkanStokList({ hanyaGudang = false } = {}) {
  const { data, isLoading, isFetching, error, refetch } = useBenarkanStokDataQuery();
  const list = useMemo(
    () => (data ? buildBenarkanStokList(data, { hanyaGudang }) : KOSONG),
    [data, hanyaGudang],
  );
  return {
    ...list,
    loading: isLoading,
    refreshing: isFetching && !isLoading,
    error,
    reload: refetch,
  };
}

export function useApplyBenarkanStokMassal() {
  const { mutateAsync, isPending } = useApplyBenarkanStokMassalMutation();
  return {
    apply: (items, onProgress, { hanyaGudang = false } = {}) =>
      mutateAsync({ items, onProgress, hanyaGudang }),
    applying: isPending,
  };
}
