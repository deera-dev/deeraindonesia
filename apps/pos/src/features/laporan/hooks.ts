import { useLaporanSubTabStore } from "./store";

export { fetchPasarHistorySales } from "./api";

export function useLaporanSubTab() {
  const subTab = useLaporanSubTabStore((s) => s.subTab);
  const setSubTab = useLaporanSubTabStore((s) => s.setSubTab);
  return { subTab, setSubTab };
}
