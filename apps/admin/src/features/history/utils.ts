import { historyName, isProductHistory } from "@deera/shared/lib/productHistory";
import { THEME } from "@deera/shared/lib/themeColors";
import type { HistoryEntry, HistorySnapshot } from "./schema";

export interface ActionMeta {
  label: string;
  color: string;
  badgeCls: string;
}

export const ACTION_META: Record<string, ActionMeta> = {
  tambah: {
    label: "Tambah Produk",
    color: THEME.success,
    badgeCls:
      "text-green-700  bg-green-50  border-green-200  dark:text-green-400  dark:bg-green-900/20  dark:border-green-800",
  },
  edit: {
    label: "Edit Produk",
    color: THEME.warning,
    badgeCls:
      "text-amber-700  bg-amber-50  border-amber-200  dark:text-amber-400  dark:bg-amber-900/20  dark:border-amber-800",
  },
  nonaktifkan: {
    label: "Sold Out Permanen",
    color: THEME.danger,
    badgeCls:
      "text-slate-700  bg-slate-100 border-slate-300  dark:text-slate-300  dark:bg-slate-800/40  dark:border-slate-600",
  },
  aktifkan: {
    label: "Diaktifkan Kembali",
    color: THEME.success,
    badgeCls:
      "text-green-700  bg-green-50  border-green-200  dark:text-green-400  dark:bg-green-900/20  dark:border-green-800",
  },
  hapus: {
    label: "Hapus Produk",
    color: THEME.danger,
    badgeCls:
      "text-red-700    bg-red-50    border-red-200    dark:text-red-400    dark:bg-red-900/20    dark:border-red-800",
  },
  "transfer-buat": {
    label: "Transfer Baru",
    color: THEME.info,
    badgeCls:
      "text-sky-700    bg-sky-50    border-sky-200    dark:text-sky-400    dark:bg-sky-900/20    dark:border-sky-800",
  },
  "transfer-approve": {
    label: "Disetujui",
    color: THEME.success,
    badgeCls:
      "text-green-700  bg-green-50  border-green-200  dark:text-green-400  dark:bg-green-900/20  dark:border-green-800",
  },
  "transfer-reject": {
    label: "Ditolak",
    color: THEME.danger,
    badgeCls:
      "text-red-700    bg-red-50    border-red-200    dark:text-red-400    dark:bg-red-900/20    dark:border-red-800",
  },
  "stok-opname": {
    label: "Stok Opname",
    color: "#a855f7",
    badgeCls:
      "text-purple-700 bg-purple-50 border-purple-200 dark:text-purple-400 dark:bg-purple-900/20 dark:border-purple-800",
  },
  "koreksi-stok": {
    label: "Koreksi Stok",
    color: "#a855f7",
    badgeCls:
      "text-purple-700 bg-purple-50 border-purple-200 dark:text-purple-400 dark:bg-purple-900/20 dark:border-purple-800",
  },
  "stok-masuk-finishing": {
    label: "Stok Masuk dari Finishing",
    color: THEME.success,
    badgeCls:
      "text-green-700  bg-green-50  border-green-200  dark:text-green-400  dark:bg-green-900/20  dark:border-green-800",
  },
  "stok-produksi": {
    label: "Stok dari Produksi Baru",
    color: THEME.success,
    badgeCls:
      "text-green-700  bg-green-50  border-green-200  dark:text-green-400  dark:bg-green-900/20  dark:border-green-800",
  },
  "batch-produksi": {
    label: "Batch Produksi",
    color: THEME.info,
    badgeCls:
      "text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-400 dark:bg-sky-900/20 dark:border-sky-800",
  },
  "hpp-simpan": {
    label: "Simpan HPP",
    color: THEME.warning,
    badgeCls:
      "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800",
  },
  "hpp-hapus": {
    label: "Hapus HPP",
    color: THEME.danger,
    badgeCls:
      "text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800",
  },
  "bahan-beli": {
    label: "Pembelian Bahan",
    color: THEME.success,
    badgeCls:
      "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-800",
  },
  "bahan-pinjam": {
    label: "Pinjam Bahan",
    color: "#8b5cf6",
    badgeCls:
      "text-violet-700 bg-violet-50 border-violet-200 dark:text-violet-400 dark:bg-violet-900/20 dark:border-violet-800",
  },
  "bahan-hapus": {
    label: "Hapus Bahan",
    color: THEME.danger,
    badgeCls:
      "text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800",
  },
  "sampel-buat": {
    label: "Sampel Baru",
    color: "#ec4899",
    badgeCls:
      "text-pink-700 bg-pink-50 border-pink-200 dark:text-pink-400 dark:bg-pink-900/20 dark:border-pink-800",
  },
  "sampel-planning-buat": {
    label: "Planning Dibuat",
    color: THEME.info,
    badgeCls:
      "text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-400 dark:bg-sky-900/20 dark:border-sky-800",
  },
  "sampel-edit": {
    label: "Sampel Diedit",
    color: THEME.warning,
    badgeCls:
      "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800",
  },
  "studio-publish": {
    label: "Publish dari Studio",
    color: "#ec4899",
    badgeCls:
      "text-pink-700 bg-pink-50 border-pink-200 dark:text-pink-400 dark:bg-pink-900/20 dark:border-pink-800",
  },
  "sampel-tandai-dibuat": {
    label: "Ditandai Sudah Dibuat",
    color: "#8b5cf6",
    badgeCls:
      "text-violet-700 bg-violet-50 border-violet-200 dark:text-violet-400 dark:bg-violet-900/20 dark:border-violet-800",
  },
  "sampel-approve-repeat": {
    label: "Repeat Approved (tanpa sampel baru)",
    color: THEME.success,
    badgeCls:
      "text-green-700 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-900/20 dark:border-green-800",
  },
  "sampel-approve": {
    label: "Sampel Approved",
    color: THEME.success,
    badgeCls:
      "text-green-700 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-900/20 dark:border-green-800",
  },
  "sampel-tahan": {
    label: "Sampel Ditahan",
    color: THEME.warning,
    badgeCls:
      "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800",
  },
  "sampel-reject": {
    label: "Sampel Ditolak",
    color: THEME.danger,
    badgeCls:
      "text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800",
  },
  "sampel-wo-buat": {
    label: "Work Order Dibuat",
    color: THEME.info,
    badgeCls:
      "text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-400 dark:bg-sky-900/20 dark:border-sky-800",
  },
  "pelanggan-tambah": {
    label: "Pelanggan Baru",
    color: THEME.info,
    badgeCls:
      "text-cyan-700 bg-cyan-50 border-cyan-200 dark:text-cyan-400 dark:bg-cyan-900/20 dark:border-cyan-800",
  },
  "pelanggan-edit": {
    label: "Pelanggan Edit",
    color: THEME.warning,
    badgeCls:
      "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800",
  },
  "pelanggan-hapus": {
    label: "Pelanggan Hapus",
    color: THEME.danger,
    badgeCls:
      "text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800",
  },
  "jahit-assign": {
    label: "Kartu Jahit Di-assign",
    color: THEME.info,
    badgeCls:
      "text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-400 dark:bg-sky-900/20 dark:border-sky-800",
  },
  "jahit-selesai": {
    label: "Kartu Jahit Selesai",
    color: THEME.success,
    badgeCls:
      "text-green-700 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-900/20 dark:border-green-800",
  },
  "jahit-batal-assign": {
    label: "Kartu Jahit Batal Assign",
    color: THEME.danger,
    badgeCls:
      "text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800",
  },
  "jahit-kembali-progress": {
    label: "Kartu Jahit Kembali Progress",
    color: THEME.warning,
    badgeCls:
      "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800",
  },
  "jahit-terima-setoran": {
    label: "Kartu Jahit Diterima",
    color: THEME.success,
    badgeCls:
      "text-green-700 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-900/20 dark:border-green-800",
  },
  "jahit-tandai-selesai": {
    label: "Kartu Jahit Ditandai Selesai",
    color: THEME.success,
    badgeCls:
      "text-green-700 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-900/20 dark:border-green-800",
  },
  "jahit-batal-terima": {
    label: "Kartu Jahit Batal Diterima",
    color: THEME.danger,
    badgeCls:
      "text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800",
  },
};

export function getMeta(action: string): ActionMeta {
  return (
    ACTION_META[action] ?? {
      label: action,
      color: THEME.accent,
      badgeCls: "text-aurum-accent bg-aurum-accent border-aurum-border-gold",
    }
  );
}

/** Title and second line of a row, for the phone card and the table alike. */
export function describeHistory(item: HistoryEntry) {
  const snapshot = item.snapshot as HistorySnapshot | null;
  const isPelanggan = item.action?.startsWith("pelanggan-");
  return {
    title: isPelanggan ? item.nama || snapshot?.nama || "Tanpa nama" : item.kode,
    sub: isPelanggan
      ? [snapshot?.no_hp, snapshot?.alamat].filter(Boolean).join(" · ")
      : historyName(item),
    hasDiff: !!(item.before_snapshot || item.snapshot),
  };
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

export interface HistoryGroup {
  key: string;
  label: string;
  items: HistoryEntry[];
}

export function groupByDate(items: HistoryEntry[]): HistoryGroup[] {
  const groups: HistoryGroup[] = [];
  let lastKey: string | null = null;
  for (const item of items) {
    const key = new Date(item.changed_at).toLocaleDateString("id-ID");
    if (key !== lastKey) {
      groups.push({ key, label: formatGroupDate(item.changed_at), items: [] });
      lastKey = key;
    }
    groups[groups.length - 1]!.items.push(item);
  }
  return groups;
}

const SKIP_KEYS = new Set([
  "id",
  "created_at",
  "updated_at",
  "position",
  "detail",
  "image",
  "video",
  "foto",
]);
const KEY_LABEL: Record<string, string> = {
  nama: "Nama",
  bahan: "Bahan",
  hpp: "HPP",
  harga: "Harga",
  warna: "Warna",
  variants: "Varian",
  status: "Status",
  catatan: "Catatan",
  total: "Total",
  total_hpp: "HPP",
  qty: "Qty",
  notes: "Catatan",
};

function fmtVal(v: unknown): string {
  if (v == null || v === "") return "kosong";
  if (Array.isArray(v)) return `${v.length} item`;
  if (typeof v === "object") return "diubah";
  if (typeof v === "number") return v.toLocaleString("id-ID");
  const s = String(v);
  return s.length > 24 ? `${s.slice(0, 24)}…` : s;
}

export function summarizeHistory(item: HistoryEntry | null | undefined): string {
  const before = item?.before_snapshot;
  const after = item?.snapshot;
  const isObj = (o: unknown): o is Record<string, unknown> =>
    !!o && typeof o === "object" && !Array.isArray(o);

  if (isObj(before) && isObj(after)) {
    const keys = Object.keys(after).filter(
      (k) =>
        !SKIP_KEYS.has(k) &&
        !(k === "nama" && isProductHistory(item?.action)) &&
        JSON.stringify(before[k]) !== JSON.stringify(after[k]),
    );
    if (keys.length === 0) return "";
    const parts = keys.slice(0, 3).map((k) => {
      const label = KEY_LABEL[k] ?? k.replace(/_/g, " ");
      const a = after[k];
      if (Array.isArray(a) || (a && typeof a === "object")) return `${label} diubah`;
      return `${label}: ${fmtVal(before[k])} → ${fmtVal(a)}`;
    });
    if (keys.length > 3) parts.push(`+${keys.length - 3} lainnya`);
    return parts.join(" · ");
  }

  if (isObj(after)) {
    const parts: string[] = [];
    const no = after.transfer_no ?? after.batch_no ?? after.nomor;
    if (no) parts.push(String(no));
    if (after.from_location && after.to_location)
      parts.push(`${after.from_location} → ${after.to_location}`);
    if (Array.isArray(after.items)) {
      const qty = after.items.reduce(
        (n: number, i: Record<string, unknown>) => n + (Number(i?.qty ?? i?.jumlah) || 0),
        0,
      );
      parts.push(qty ? `${after.items.length} baris · ${qty} pcs` : `${after.items.length} item`);
    }
    if (after.total_kain) parts.push(`${after.total_kain} potong`);
    if (after.total_hpp) parts.push(`HPP Rp ${Number(after.total_hpp).toLocaleString("id-ID")}`);
    if (after.hpp_per_item)
      parts.push(`Rp ${Number(after.hpp_per_item).toLocaleString("id-ID")}/baju`);
    if (after.bahan && !parts.length) parts.push(String(after.bahan));
    if (after.catatan || after.notes) parts.push(String(after.catatan ?? after.notes).slice(0, 40));
    return parts.slice(0, 4).join(" · ");
  }
  return "";
}
