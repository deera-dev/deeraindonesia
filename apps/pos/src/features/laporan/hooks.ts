import { useEffect, useState } from "react";
import type { LocalSale } from "../../lib/db";
import { localDateStr } from "../../shared/lib/localDate";
import { fetchPasarHistorySales } from "./api";
import { useLaporanSubTabStore } from "./store";
import { groupPasarDays, type PasarDay, saleDay } from "./utils";

const HISTORY_MS = 90 * 24 * 60 * 60 * 1000;

/** Market days of the last 90 days, without today. */
export function usePasarHistory(today: string) {
  const [state, setState] = useState<{ days: PasarDay[]; loading: boolean; failed: boolean }>({
    days: [],
    loading: true,
    failed: false,
  });

  useEffect(() => {
    let cancelled = false;
    const since = localDateStr(new Date(Date.now() - HISTORY_MS));
    fetchPasarHistorySales(since, today).then((data) => {
      if (cancelled) return;
      const sales = ((data ?? []) as LocalSale[]).filter((s) => saleDay(s) !== today);
      setState({ days: groupPasarDays(sales), loading: false, failed: data === null });
    });
    return () => {
      cancelled = true;
    };
  }, [today]);

  return state;
}

export function useLaporanSubTab() {
  const subTab = useLaporanSubTabStore((s) => s.subTab);
  const setSubTab = useLaporanSubTabStore((s) => s.setSubTab);
  return { subTab, setSubTab };
}
