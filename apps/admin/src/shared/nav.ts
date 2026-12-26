import { usePendingTransferCount } from "@deera/shared/features/transfers/hooks";
import { ChartColumn, Factory, House, type LucideIcon, Package, Users } from "lucide-react";

export type BadgeKey = "transfer";

export interface NavPage {
  to: string;
  label: string;
  desc: string;
  badgeKey?: BadgeKey;
}

export interface NavGroup {
  key: "beranda" | "stok" | "produksi" | "penjualan" | "laporan";
  to: string;
  label: string;
  Icon: LucideIcon;
  pages: NavPage[];
}

export const NAV_GROUPS: NavGroup[] = [
  { key: "beranda", to: "/", label: "Beranda", Icon: House, pages: [] },
  {
    key: "stok",
    to: "/stok",
    label: "Produk & Stok",
    Icon: Package,
    pages: [
      { to: "/stok/produk", label: "Produk", desc: "Lihat, ubah, dan bagikan produk." },
      { to: "/stok/hitung", label: "Hitung Stok", desc: "Hitung stok fisik per lokasi." },
      {
        to: "/stok/cocokkan",
        label: "Cocokkan Stok",
        desc: "Samakan stok dengan catatan produksi.",
      },
      {
        to: "/stok/transfer",
        label: "Transfer Stok",
        desc: "Pindahkan barang antar lokasi dengan persetujuan.",
        badgeKey: "transfer",
      },
      {
        to: "/stok/ekspedisi",
        label: "Kirim ke Ekspedisi",
        desc: "Surat jalan untuk paket ke ekspedisi.",
      },
      {
        to: "/stok/pasar",
        label: "Persiapan Pasar",
        desc: "Cek barang yang perlu dibawa ke pasar.",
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
        desc: "Rencanakan model baru dan tinjau sampelnya.",
      },
      {
        to: "/produksi/batch",
        label: "Batch Produksi",
        desc: "Catat produksi baru dan jumlah per warna.",
      },
      {
        to: "/produksi/jahit",
        label: "Jahit Tim Sendiri",
        desc: "Catat setoran jahit dari tim sendiri.",
      },
      {
        to: "/produksi/vendor",
        label: "CMT",
        desc: "Kirim potongan ke penjahit luar dan catat setorannya.",
      },
      { to: "/produksi/bahan", label: "Bahan", desc: "Catat pembelian, pinjaman, dan sisa bahan." },
      { to: "/produksi/hpp", label: "HPP", desc: "Hitung biaya per baju dari bahan dan upah." },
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
        desc: "Data pelanggan dan calon pelanggan.",
      },
      { to: "/penjualan/ngorder", label: "Ngorder", desc: "Peta toko dan jadwal kunjungan." },
      {
        to: "/penjualan/wa-massal",
        label: "WA Massal",
        desc: "Kirim pesan WhatsApp ke banyak toko sekaligus.",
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
        desc: "Ringkasan penjualan, stok, dan produksi.",
      },
      {
        to: "/laporan/katalog",
        label: "Pengunjung Katalog",
        desc: "Berapa orang yang membuka katalog.",
      },
      {
        to: "/laporan/keuangan",
        label: "Keuangan",
        desc: "Omset, modal, dan keuntungan per hari dan per minggu.",
      },
      {
        to: "/laporan/bep",
        label: "BEP",
        desc: "Berapa pcs harus terjual supaya ongkos pasar tertutup.",
      },
      { to: "/laporan/riwayat", label: "Riwayat Perubahan", desc: "Siapa mengubah apa dan kapan." },
    ],
  },
];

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
  "/transfer": "/stok/transfer",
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
  "/penjualan/wa-massal": "/penjualan/ngorder?tab=blast",
};
