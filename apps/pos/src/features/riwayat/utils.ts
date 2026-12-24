import { localDateStr } from "../../shared/lib/localDate";
import type { ActionMeta, DateRange, RiwayatCategory, RiwayatItem, RiwayatPreset } from "./schema";

export const ACTION_META: Record<string, ActionMeta> = {
  sale: {
    label: "Penjualan",
    badgeCls: "text-aurum-success bg-aurum-success-soft border-aurum-success/40",
  },
  retur: {
    label: "Retur",
    badgeCls: "text-aurum-danger bg-aurum-danger-soft border-aurum-danger/40",
  },
  "pelanggan-tambah": {
    label: "Tambah Pelanggan",
    badgeCls: "text-aurum-success bg-aurum-success-soft border-aurum-success/40",
  },
  "pelanggan-edit": {
    label: "Edit Pelanggan",
    badgeCls: "text-aurum-warning bg-aurum-warning-soft border-aurum-warning/40",
  },
  "pelanggan-hapus": {
    label: "Hapus Pelanggan",
    badgeCls: "text-aurum-danger bg-aurum-danger-soft border-aurum-danger/40",
  },
  tambah: {
    label: "Tambah Produk",
    badgeCls: "text-aurum-success bg-aurum-success-soft border-aurum-success/40",
  },
  edit: {
    label: "Edit Produk",
    badgeCls: "text-aurum-warning bg-aurum-warning-soft border-aurum-warning/40",
  },
  hapus: {
    label: "Hapus Produk",
    badgeCls: "text-aurum-danger bg-aurum-danger-soft border-aurum-danger/40",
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
    badgeCls: "text-aurum-success bg-aurum-success-soft border-aurum-success/40",
  },
  "transfer-reject": {
    label: "Transfer Ditolak",
    badgeCls: "text-aurum-danger bg-aurum-danger-soft border-aurum-danger/40",
  },
  "batch-produksi": {
    label: "Batch Produksi",
    badgeCls: "text-aurum-accent bg-aurum-accent-soft border-aurum-accent/40",
  },
  "hpp-simpan": {
    label: "Simpan HPP",
    badgeCls: "text-aurum-warning bg-aurum-warning-soft border-aurum-warning/40",
  },
  "hpp-hapus": {
    label: "Hapus HPP",
    badgeCls: "text-aurum-danger bg-aurum-danger-soft border-aurum-danger/40",
  },
  "bahan-beli": {
    label: "Pembelian Bahan",
    badgeCls: "text-aurum-success bg-aurum-success-soft border-aurum-success/40",
  },
  "bahan-pinjam": {
    label: "Pinjam Bahan",
    badgeCls:
      "text-violet-700 bg-violet-50 border-violet-200 dark:text-violet-400 dark:bg-violet-900/20 dark:border-violet-800",
  },
  "bahan-hapus": {
    label: "Hapus Bahan",
    badgeCls: "text-aurum-danger bg-aurum-danger-soft border-aurum-danger/40",
  },
};

export function getMeta(action: string): ActionMeta {
  return (
    ACTION_META[action] ?? {
      label: action,
      badgeCls: "text-aurum-accent bg-aurum-accent-soft border-aurum-accent/40",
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
  const today = localDateStr(now);
  if (preset === "today") return { dateFrom: today, dateTo: today };
  if (preset === "week") {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return { dateFrom: localDateStr(d), dateTo: today };
  }
  if (preset === "month") {
    const d = new Date(now);
    d.setDate(d.getDate() - 29);
    return { dateFrom: localDateStr(d), dateTo: today };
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
