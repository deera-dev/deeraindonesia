import { CREATE_WORDS, type SearchPlace } from "@deera/shared/features/search/hooks";
import { History, Plus } from "lucide-react";
import { NAV_ITEMS } from "../../shared/components/PosNav";
import { LAPORAN_TABS } from "../laporan/subTabs";

const PAGE_WORDS: Record<string, string> = {
  "/": "jual jualan transaksi baru keranjang bayar produk stok beranda home",
  "/penjualan": "transaksi nota struk retur riwayat jual edit hapus foto surat jalan",
  "/pelanggan": "pembeli customer nomor hp alamat belanja",
  "/laporan": "omset omzet ringkasan rekap",
};

const REPORT_WORDS: Record<string, string> = {
  ringkasan: "omset omzet total rekap hari ini",
  pasar: "cideng tegalgubug bep biaya lapak",
  stok: "barang laku terjual habis",
  pembeli: "pelanggan langganan terbanyak",
};

const iconOf = (to: string) => NAV_ITEMS.find((n) => n.to === to)!.icon;

export const POS_PLACES: SearchPlace[] = [
  ...NAV_ITEMS.map(({ to, label, icon }) => ({
    id: to,
    title: label,
    detail: "Halaman",
    words: PAGE_WORDS[to] ?? "",
    Icon: icon,
    target: { page: to },
    quick: true,
  })),
  {
    id: "keep",
    title: "Keep",
    detail: "Penjualan",
    words: "simpan titip belum dibayar disisihkan pesanan utang kirim lunas",
    Icon: iconOf("/penjualan"),
    target: { page: "/penjualan", tab: "keep" },
    quick: true,
  },
  {
    id: "new-customer",
    title: "Tambah pelanggan",
    detail: "Pelanggan",
    words: `${CREATE_WORDS} pembeli customer`,
    Icon: Plus,
    target: { page: "/pelanggan", create: true },
  },
  ...LAPORAN_TABS.map(({ value, label }) => ({
    id: `report-${value}`,
    title: `Laporan ${label.toLowerCase()}`,
    detail: "Laporan",
    words: REPORT_WORDS[value] ?? "",
    Icon: iconOf("/laporan"),
    target: { page: "/laporan", tab: value },
  })),
  {
    id: "/riwayat",
    title: "Riwayat Perubahan",
    detail: "Siapa mengubah apa",
    words: "history log audit aktivitas",
    Icon: History,
    target: { page: "/riwayat" },
  },
];
