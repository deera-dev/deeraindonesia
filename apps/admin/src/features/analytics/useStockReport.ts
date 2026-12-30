import { useProducts } from "@deera/shared/features/products/hooks";
import { useMemo } from "react";
import { useTargetSeriQty } from "../pasar-restock/hooks";
import { useStockSourcesQuery } from "./queries";
import { buildStockActions, stockLists } from "./stockActions";
import { countStates, type StockProduct, stockFacts } from "./stockFacts";
import { stockPlan } from "./stockPlan";
import type { StockPlan } from "./stockSchema";

const EMPTY_PLAN: StockPlan = {
  toNgorder: [],
  toMove: [],
  toDiscount: [],
  atLoss: [],
  toMarket: [],
  toRemake: [],
};

/**
 * The goods as they stand now, and what can be done with them. The dates of the filter don't count
 * here: goods are judged by today's stock and 90 days of sales, whatever period is on screen.
 */
export function useStockReport({
  location = null,
  kode = null,
}: {
  location?: string | null;
  kode?: string | null;
} = {}) {
  const { data: sources, isLoading, error, refetch } = useStockSourcesQuery();
  const { products, loading: productsLoading, error: productsError } = useProducts();
  const { target: cideng } = useTargetSeriQty("cideng");
  const { target: tegalgubug } = useTargetSeriQty("tegalgubug");
  const isReady = !!sources && !!products;

  const facts = useMemo(() => {
    if (!isReady) return [];
    const all = stockFacts(sources, products as StockProduct[], { location });
    return kode ? all.filter((f) => f.kode === kode) : all;
  }, [isReady, sources, products, location, kode]);
  const plan = useMemo(
    () =>
      isReady ? stockPlan(sources, products as StockProduct[], { cideng, tegalgubug }) : EMPTY_PLAN,
    [isReady, sources, products, cideng, tegalgubug],
  );
  const actions = useMemo(() => buildStockActions(plan), [plan]);
  const lists = useMemo(() => {
    const all = stockLists(facts, plan);
    if (!kode) return all;
    const own = Object.entries(all).map(([key, rows]) => [
      key,
      rows.filter((r) => r.kode === kode),
    ]);
    return Object.fromEntries(own) as typeof all;
  }, [facts, plan, kode]);

  return {
    facts,
    plan,
    actions,
    lists,
    states: countStates(facts),
    loading: isLoading || productsLoading,
    error: isReady ? null : (error ?? productsError),
    refetch,
  };
}
