import { usePendingTransferCount } from "@deera/shared/features/transfers/hooks";
import { ChartColumn, Factory, House, type LucideIcon, Package, Users } from "lucide-react";

export type BadgeKey = "transfer";

export interface NavPage {
  to: string;
  label: string;
  badgeKey?: BadgeKey;
}

export interface NavGroup {
  key: "beranda" | "stok" | "produksi" | "penjualan" | "laporan";
  to: string;
  label: string;
  short?: string;
  Icon: LucideIcon;
  pages: NavPage[];
}

export const NAV_GROUPS: NavGroup[] = [
  { key: "beranda", to: "/", label: "Beranda", Icon: House, pages: [] },
  {
    key: "stok",
    to: "/stok",
    label: "Produk & Stok",
    short: "Produk",
    Icon: Package,
    pages: [
      { to: "/stok/produk", label: "Produk" },
      { to: "/stok/hitung", label: "Hitung Stok" },
      {
        to: "/stok/cocokkan",
        label: "Cocokkan Stok",
      },
      {
        to: "/stok/transfer",
        label: "Transfer Stok",
        badgeKey: "transfer",
      },
      {
        to: "/stok/ekspedisi",
        label: "Kirim ke Ekspedisi",
      },
      {
        to: "/stok/pasar",
        label: "Persiapan Pasar",
      },
    ],
  },
  {
    key: "produksi",
    to: "/produksi",
    label: "Produksi",
    Icon: Factory,
    pages: [
      {
        to: "/produksi/rencana",
        label: "Rencana & Sampel",
      },
      {
        to: "/produksi/batch",
        label: "Batch Produksi",
      },
      {
        to: "/produksi/jahit",
        label: "Jahit Tim Sendiri",
      },
      {
        to: "/produksi/vendor",
        label: "CMT",
      },
      { to: "/produksi/bahan", label: "Bahan" },
      { to: "/produksi/hpp", label: "HPP" },
    ],
  },
  {
    key: "penjualan",
    to: "/penjualan",
    label: "Penjualan",
    Icon: Users,
    pages: [
      {
        to: "/penjualan/pelanggan",
        label: "Pelanggan",
      },
      { to: "/penjualan/ngorder", label: "Ngorder" },
      {
        to: "/penjualan/wa-massal",
        label: "WA Massal",
      },
    ],
  },
  {
    key: "laporan",
    to: "/laporan",
    label: "Laporan",
    Icon: ChartColumn,
    pages: [
      {
        to: "/laporan/dasbor",
        label: "Dasbor",
      },
      {
        to: "/laporan/katalog",
        label: "Pengunjung Katalog",
      },
      {
        to: "/laporan/keuangan",
        label: "Keuangan",
      },
      {
        to: "/laporan/bep",
        label: "BEP",
      },
      { to: "/laporan/riwayat", label: "Riwayat Perubahan" },
    ],
  },
];

export function groupHome(group: NavGroup) {
  return group.pages[0]?.to ?? group.to;
}

export function isGroupActive(group: NavGroup, pathname: string) {
  if (group.to === "/") return pathname === "/";
  return pathname === group.to || pathname.startsWith(`${group.to}/`);
}

export function isPageActive(page: NavPage, pathname: string) {
  return pathname === page.to || pathname.startsWith(`${page.to}/`);
}

export function useNavBadges(): Record<BadgeKey, number> {
  return { transfer: usePendingTransferCount() };
}

export function groupBadgeCount(group: NavGroup, badges: Record<BadgeKey, number>) {
  return group.pages.reduce((sum, p) => sum + (p.badgeKey ? badges[p.badgeKey] : 0), 0);
}

export function formatBadgeCount(n: number) {
  return n > 9 ? "9+" : String(n);
}

export const OLD_PATHS: Record<string, string> = {
  "/stok-opname": "/stok/hitung",
  "/stok-opname/benarkan-stok": "/stok/cocokkan/massal",
  "/buku-potongan": "/stok/cocokkan",
  "/transfer": "/stok/transfer?tab=pending",
  "/pasar-restock": "/stok/pasar",
  "/produksi/sampel": "/produksi/rencana",
  "/produksi/record": "/produksi/batch",
  "/produksi/cmt": "/produksi/vendor",
  "/pelanggan": "/penjualan/pelanggan",
  "/calon-customer": "/penjualan/pelanggan?tab=calon",
  "/ngorder": "/penjualan/ngorder",
  "/analytics": "/laporan/dasbor",
  "/trafik": "/laporan/katalog",
  "/history": "/laporan/riwayat",
};
