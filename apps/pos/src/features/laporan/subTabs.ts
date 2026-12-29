export type LaporanSubTab = "transaksi" | "ringkasan" | "stok" | "pembeli" | "pasar";

export type LaporanTab = Exclude<LaporanSubTab, "transaksi">;

export const DEFAULT_SUB_TAB: LaporanSubTab = "ringkasan";

export const LAPORAN_TABS: { value: LaporanTab; label: string }[] = [
  { value: "ringkasan", label: "Ringkasan" },
  { value: "pasar", label: "Pasar" },
  { value: "stok", label: "Stok" },
  { value: "pembeli", label: "Pembeli" },
];
