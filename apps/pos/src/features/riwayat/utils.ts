import type { ActionMeta, DateRange, RiwayatCategory, RiwayatItem, RiwayatPreset } from "./schema";

export const ACTION_META: Record<string, ActionMeta> = {
  sale: {
    label: "Penjualan",
    badgeCls:
      "text-green-700  bg-green-50  border-green-200  dark:text-green-400  dark:bg-green-900/20  dark:border-green-800",
  },
  retur: {
    label: "Retur",
    badgeCls:
      "text-red-700    bg-red-50    border-red-200    dark:text-red-400    dark:bg-red-900/20    dark:border-red-800",
  },
  "pelanggan-tambah": {
    label: "Tambah Pelanggan",
    badgeCls:
      "text-green-700  bg-green-50  border-green-200  dark:text-green-400  dark:bg-green-900/20  dark:border-green-800",
  },
  "pelanggan-edit": {
    label: "Edit Pelanggan",
    badgeCls:
      "text-amber-700  bg-amber-50  border-amber-200  dark:text-amber-400  dark:bg-amber-900/20  dark:border-amber-800",
  },
  "pelanggan-hapus": {
    label: "Hapus Pelanggan",
    badgeCls:
      "text-red-700    bg-red-50    border-red-200    dark:text-red-400    dark:bg-red-900/20    dark:border-red-800",
  },
  tambah: {
    label: "Tambah Produk",
    badgeCls:
      "text-green-700  bg-green-50  border-green-200  dark:text-green-400  dark:bg-green-900/20  dark:border-green-800",
  },
  edit: {
    label: "Edit Produk",
    badgeCls:
      "text-amber-700  bg-amber-50  border-amber-200  dark:text-amber-400  dark:bg-amber-900/20  dark:border-amber-800",
  },
  hapus: {
    label: "Hapus Produk",
    badgeCls:
      "text-red-700    bg-red-50    border-red-200    dark:text-red-400    dark:bg-red-900/20    dark:border-red-800",
  },
  "stok-opname": {
    label: "Stok Opname",
    badgeCls:
      "text-purple-700 bg-purple-50 border-purple-200 dark:text-purple-400 dark:bg-purple-900/20 dark:border-purple-800",
  },
  "transfer-buat": {
    label: "Transfer Baru",
    badgeCls:
      "text-blue-700   bg-blue-50   border-blue-200   dark:text-blue-400   dark:bg-blue-900/20   dark:border-blue-800",
  },
  "transfer-approve": {
    label: "Transfer Disetujui",
    badgeCls:
      "text-green-700  bg-green-50  border-green-200  dark:text-green-400  dark:bg-green-900/20  dark:border-green-800",
  },
  "transfer-reject": {
    label: "Transfer Ditolak",
    badgeCls:
      "text-red-700    bg-red-50    border-red-200    dark:text-red-400    dark:bg-red-900/20    dark:border-red-800",
  },
  "batch-produksi": {
    label: "Batch Produksi",
    badgeCls:
      "text-sky-700    bg-sky-50    border-sky-200    dark:text-sky-400    dark:bg-sky-900/20    dark:border-sky-800",
  },
  "hpp-simpan": {
    label: "Simpan HPP",
    badgeCls:
      "text-amber-700  bg-amber-50  border-amber-200  dark:text-amber-400  dark:bg-amber-900/20  dark:border-amber-800",
  },
  "hpp-hapus": {
    label: "Hapus HPP",
    badgeCls:
      "text-red-700    bg-red-50    border-red-200    dark:text-red-400    dark:bg-red-900/20    dark:border-red-800",
  },
  "bahan-beli": {
    label: "Pembelian Bahan",
    badgeCls:
      "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-800",
  },
  "bahan-pinjam": {
    label: "Pinjam Bahan",
    badgeCls:
      "text-violet-700 bg-violet-50 border-violet-200 dark:text-violet-400 dark:bg-violet-900/20 dark:border-violet-800",
  },
  "bahan-hapus": {
    label: "Hapus Bahan",
    badgeCls:
      "text-red-700    bg-red-50    border-red-200    dark:text-red-400    dark:bg-red-900/20    dark:border-red-800",
  },
};

export function getMeta(action: string): ActionMeta {
  return (
    ACTION_META[action] ?? {
      label: action,
      badgeCls: "text-skin-accent-text bg-skin-gold border-skin-bdr-gold",
    }
  );
}

export const CATEGORY_FILTERS: { value: RiwayatCategory; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "transaksi", label: "Transaksi" },
  { value: "pelanggan", label: "Pelanggan" },
  { value: "produk", label: "Produk" },
  { value: "stok", label: "Stok" },
  { value: "produksi", label: "Produksi" },
];

export const DATE_PRESETS: { value: RiwayatPreset; label: string }[] = [
  { value: "today", label: "Hari Ini" },
  { value: "week", label: "7 Hari" },
  { value: "month", label: "30 Hari" },
  { value: "all", label: "Semua" },
];

export function presetToDates(preset: string): DateRange {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  if (preset === "today") return { dateFrom: today, dateTo: today };
  if (preset === "week") {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return { dateFrom: d.toISOString().slice(0, 10), dateTo: today };
  }
  if (preset === "month") {
    const d = new Date(now);
    d.setDate(d.getDate() - 29);
    return { dateFrom: d.toISOString().slice(0, 10), dateTo: today };
  }
  return { dateFrom: null, dateTo: null };
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function formatGroupDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const itemDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = (today.getTime() - itemDay.getTime()) / 86400000;
  if (diff === 0) return "Hari Ini";
  if (diff === 1) return "Kemarin";
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export interface RiwayatGroup {
  key: string;
  label: string;
  items: RiwayatItem[];
}

export function groupByDate(items: RiwayatItem[]): RiwayatGroup[] {
  const groups: RiwayatGroup[] = [];
  let lastKey: string | null = null;
  for (const item of items) {
    const key = new Date(item.changed_at).toLocaleDateString("id-ID");
    if (key !== lastKey) {
      groups.push({ key, label: formatGroupDate(item.changed_at), items: [] });
      lastKey = key;
    }
    groups[groups.length - 1]?.items.push(item);
  }
  return groups;
}

export function formatRp(n: number | string | null | undefined): string {
  if (!n && n !== 0) return "–";
  return "Rp " + Number(n).toLocaleString("id-ID");
}
