import { useMemo } from "react";
import { useBenarkanStokDataQuery, useApplyBenarkanStokMassalMutation } from "./queries";
import { buildBenarkanStokList } from "./utils";

const KOSONG = { perluDibenarkan: [], perluDicek: [] };

export function useBenarkanStokList() {
  const { data, isLoading, isFetching, error, refetch } = useBenarkanStokDataQuery();
  const list = useMemo(() => (data ? buildBenarkanStokList(data) : KOSONG), [data]);
  return { ...list, loading: isLoading, refreshing: isFetching && !isLoading, error, reload: refetch };
}

export function useApplyBenarkanStokMassal() {
  const { mutateAsync, isPending } = useApplyBenarkanStokMassalMutation();
  return {
    apply: (items, onProgress) => mutateAsync({ items, onProgress }),
    applying: isPending,
  };
}
