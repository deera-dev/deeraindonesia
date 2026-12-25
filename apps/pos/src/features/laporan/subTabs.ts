export type LaporanSubTab =
  | "transaksi"
  | "ringkasan"
  | "keuangan"
  | "stok"
  | "pembeli"
  | "pasar"
  | "bep";

export type LaporanTab = Exclude<LaporanSubTab, "transaksi">;

export const DEFAULT_SUB_TAB: LaporanSubTab = "ringkasan";

export const LAPORAN_TABS: { value: LaporanTab; label: string }[] = [
  { value: "ringkasan", label: "Ringkasan" },
  { value: "pasar", label: "Pasar" },
  { value: "stok", label: "Stok" },
  { value: "pembeli", label: "Pembeli" },
  { value: "keuangan", label: "Keuangan" },
  { value: "bep", label: "BEP" },
];
