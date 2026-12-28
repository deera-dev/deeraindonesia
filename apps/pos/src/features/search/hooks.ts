import { filterByText, type SearchResults } from "@deera/shared/features/search/hooks";
import { useSearchRecordsQuery } from "@deera/shared/features/search/queries";
import { useEffect, useState } from "react";
import { usePosShell } from "../../shared/posShell";
import { useKeepOrdersQuery } from "../keep";
import { EMPTY_FOUND, type LocalFound, searchLocal } from "./api";
import { customerItem, keepItem, productItem, saleItems } from "./records";

function useLocalSearch(query: string) {
  const [state, setState] = useState<{ query: string; found: LocalFound }>({
    query: "",
    found: EMPTY_FOUND,
  });
  useEffect(() => {
    let isCurrent = true;
    searchLocal(query)
      .catch(() => EMPTY_FOUND)
      .then((found) => isCurrent && setState({ query, found }));
    return () => {
      isCurrent = false;
    };
  }, [query]);
  return { found: state.found, isSettled: state.query === query };
}

export function usePosSearchResults(query: string, settledQuery: string): SearchResults {
  const { isOnline } = usePosShell().sync;
  const { found, isSettled } = useLocalSearch(query);
  const { data: keeps = [] } = useKeepOrdersQuery();
  const canAskServer = isOnline && isSettled && query === settledQuery;
  const records = useSearchRecordsQuery("pos", canAskServer ? query : "", found.kodes);
  const serverSales = isOnline && query.length >= 2 ? (records.data?.records ?? []) : [];
  const keepsFound = filterByText(keeps, query, (k) => [
    k.buyer_name,
    k.buyer_hp,
    ...(k.items ?? []).map((i) => i.kode),
  ]);

  return {
    groups: [
      { key: "products", label: "Produk", items: found.products.map(productItem) },
      { key: "customers", label: "Pelanggan", items: found.customers.map(customerItem) },
      { key: "keeps", label: "Keep", items: keepsFound.map(keepItem) },
      { key: "sales", label: "Transaksi", items: saleItems(found.sales, serverSales) },
    ],
    loading: !isSettled || (isOnline && records.isFetching),
    failed: isOnline && (records.isError || (records.data?.failed.length ?? 0) > 0),
    note: isOnline ? null : "Tidak ada internet, jadi yang dicari hanya data di HP ini.",
    retry: () => records.refetch(),
  };
}
