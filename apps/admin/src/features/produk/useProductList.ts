import type { Product } from "@deera/shared/features/products/schema";
import { byUse } from "@deera/shared/lib/suggest";
import { useMemo, useState } from "react";
import { quickPatch } from "./filterOptions";
import {
  useKodeBelumKePasar,
  useKolaseByKode,
  useProductBadges,
  useProductFilter,
  useSoldQtyMap,
} from "./hooks";
import type { StokMap } from "./schema";
import { filterAndSortProducts } from "./utils";

/** The products on the page after search, chips and the filter sheet. */
export function useProductList(
  products: Product[],
  stokMap: StokMap,
  { initialSearch, needsKolase }: { initialSearch: string; needsKolase: boolean },
) {
  const filter = useProductFilter();
  const { applied, draft, isModalOpen, patchApplied, resetAll } = filter;
  const [search, setSearch] = useState(initialSearch);
  const [badge, setBadge] = useState<string | null>(null);
  const badges = useProductBadges();
  const soldQtyMap = useSoldQtyMap();
  const belumKePasarMap = useKodeBelumKePasar();
  const byFoto = (applied.foto ?? "semua") !== "semua" || (draft.foto ?? "semua") !== "semua";
  const { kolaseByKode } = useKolaseByKode(needsKolase || byFoto);

  const list = useMemo(() => {
    const sources = { stokMap, soldQtyMap, search, belumKePasarMap, kolaseByKode };
    const byBadge = (p: Product) =>
      !badge || (badge === "any" ? !!badges[p.kode] : badges[p.kode] === badge);
    const run = (f: typeof applied) => filterAndSortProducts(products, f, sources).filter(byBadge);
    return { shown: run(applied), preview: isModalOpen ? run(draft).length : 0 };
  }, [
    products,
    applied,
    draft,
    isModalOpen,
    stokMap,
    soldQtyMap,
    search,
    belumKePasarMap,
    kolaseByKode,
    badge,
    badges,
  ]);

  const words = useMemo(
    () => [...products.map((p) => p.kode), ...byUse(products.map((p) => p.bahan))],
    [products],
  );

  return {
    ...list,
    words,
    filter,
    search,
    setSearch,
    badge,
    setBadge,
    badges,
    belumKePasarMap,
    kolaseByKode,
    setQuick: (value: string | null) => {
      const next = quickPatch(value);
      patchApplied(next.patch);
      setBadge(next.badge);
    },
    clear: () => {
      resetAll();
      setBadge(null);
    },
  };
}

export type ProductList = ReturnType<typeof useProductList>;
