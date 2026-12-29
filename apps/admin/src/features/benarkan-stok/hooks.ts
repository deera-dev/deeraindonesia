import { useMemo } from "react";
import type { BenarkanApplyItem } from "./api";
import { useApplyBenarkanStokMassalMutation, useBenarkanStokDataQuery } from "./queries";
import { type BenarkanStokList, buildBenarkanStokList } from "./utils";

const KOSONG: BenarkanStokList = { perluDibenarkan: [], perluDicek: [] };

export function useBenarkanStokList({ hanyaGudang = false }: { hanyaGudang?: boolean } = {}) {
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
    apply: (
      items: BenarkanApplyItem[],
      onProgress?: (done: number, total: number) => void,
      { hanyaGudang = false }: { hanyaGudang?: boolean } = {},
    ) => mutateAsync({ items, onProgress, hanyaGudang }),
    applying: isPending,
  };
}
