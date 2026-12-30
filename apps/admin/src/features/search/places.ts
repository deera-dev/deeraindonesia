import {
  CREATE_WORDS,
  type SearchPlace,
  type SearchTarget,
} from "@deera/shared/features/search/hooks";
import { Bell, type LucideIcon, Plus, ScanLine } from "lucide-react";
import { NAV_GROUPS } from "../../shared/nav";

const PAGE_WORDS: Record<string, string> = {
  "/stok/produk":
    "barang baju gamis kode katalog stok harga jual foto cetak label barcode sku bagikan share unduh gambar sold out",
  "/stok/hitung": "stok opname so stock cek fisik hitungan gudang cideng tegalgubug",
  "/stok/cocokkan": "buku potongan target produksi expected selisih rekonsiliasi",
  "/stok/transfer":
    "pindah barang kirim pasar gudang cideng tegalgubug surat jalan setujui approve",
  "/stok/ekspedisi": "pengiriman paket karung surat jalan kurir cargo resi penerima",
  "/stok/pasar": "restock isi ulang bawa barang lapak cideng tegalgubug ngorder saran",
  "/produksi/rencana":
    "planning sampel sample work order wo model baru produksi ulang repeat potong",
  "/produksi/batch": "catatan produksi potong potongan kain record hasil",
  "/produksi/jahit": "penjahit kartu papan setoran bagikan terima jahitan qr",
  "/produksi/vendor": "vendor jahit luar makloon kirim potongan setor invoice kasbon",
  "/produksi/bahan": "kain pembelian supplier utang tagihan jatuh tempo beli pinjam stok bahan",
  "/produksi/hpp": "modal harga pokok biaya template kalkulator",
  "/penjualan/pelanggan": "customer pembeli nomor hp wa alamat kontak belanja",
  "/penjualan/ngorder": "toko peta sales kunjungan reseller grosir map lokasi",
  "/penjualan/wa-massal": "whatsapp blast broadcast pesan promo kirim",
  "/laporan/dasbor":
    "analytics dashboard kota deera omzet omset penjualan terlaris tren prediksi grafik statistik",
  "/laporan/katalog": "trafik traffic website visitor kunjungan instagram tiktok",
  "/laporan/keuangan": "untung laba rugi profit pemasukan omzet uang",
  "/laporan/bep": "balik modal break even biaya pasar titik impas",
  "/laporan/riwayat": "history log audit siapa mengubah aktivitas hapus",
};

function quickPages(): SearchPlace[] {
  return NAV_GROUPS.flatMap((group) =>
    group.pages.map((page) => ({
      id: page.to,
      title: page.label,
      detail: group.label,
      words: PAGE_WORDS[page.to] ?? "",
      Icon: group.Icon,
      target: { page: page.to },
    })),
  );
}

const iconOf = (page: string): LucideIcon =>
  NAV_GROUPS.find((g) => g.to !== "/" && page.startsWith(g.to))?.Icon ?? Bell;

function inside(title: string, detail: string, words: string, target: SearchTarget): SearchPlace {
  return { id: title, title, detail, words, Icon: iconOf(target.page), target };
}

function create(
  title: string,
  detail: string,
  words: string,
  target: SearchTarget,
  quick = false,
): SearchPlace {
  return {
    id: title,
    title,
    detail,
    words: `${CREATE_WORDS} ${words}`,
    Icon: Plus,
    target: { ...target, create: true },
    quick,
  };
}

export const ADMIN_PLACES: SearchPlace[] = [
  {
    id: "home",
    title: "Beranda",
    detail: "Halaman utama",
    words: "home hari ini perlu tindakan ringkasan",
    Icon: NAV_GROUPS[0]!.Icon,
    target: { page: "/" },
  },
  ...quickPages(),
  {
    id: "notifications",
    title: "Notifikasi",
    detail: "Pemberitahuan terbaru",
    words: "pemberitahuan lonceng info",
    Icon: Bell,
    target: { page: "/notifikasi" },
  },
  create(
    "Transfer baru",
    "Transfer Stok",
    "pindah kirim barang pasar surat jalan",
    {
      page: "/stok/transfer",
    },
    true,
  ),
  create(
    "Produk baru",
    "Batch Produksi",
    "barang kode batch catatan produksi potong",
    {
      page: "/produksi/batch",
    },
    true,
  ),
  create(
    "Rencana baru",
    "Rencana & Sampel",
    "planning model sampel produksi ulang repeat",
    {
      page: "/produksi/rencana",
    },
    true,
  ),
  {
    id: "scan-card",
    title: "Scan kartu jahit",
    detail: "Bagikan ke penjahit atau terima setoran",
    words: "qr kamera setor terima jahitan bagikan",
    Icon: ScanLine,
    target: { page: "/produksi/jahit", create: true },
    quick: true,
  },
  create("Pengiriman ekspedisi baru", "Kirim ke Ekspedisi", "paket karung surat jalan", {
    page: "/stok/ekspedisi",
  }),
  create("Kirim potongan ke CMT", "CMT Jahit", "vendor jahit luar", {
    page: "/produksi/vendor",
    tab: "jahit",
  }),
  create("Pembelian bahan baru", "Bahan", "kain beli supplier", {
    page: "/produksi/bahan",
    tab: "pembelian",
  }),
  create("Pinjam bahan baru", "Bahan", "kain pinjaman", { page: "/produksi/bahan", tab: "pinjam" }),
  create("HPP baru", "HPP", "modal harga pokok template", {
    page: "/produksi/hpp",
    tab: "template",
  }),
  create("Calon pelanggan baru", "Pelanggan", "customer prospek", {
    page: "/penjualan/pelanggan",
    tab: "calon",
  }),
  create("Toko baru", "Ngorder", "reseller grosir", { page: "/penjualan/ngorder", tab: "peta" }),
  create("Jadwal ngorder baru", "Ngorder", "trip perjalanan", {
    page: "/penjualan/ngorder",
    tab: "jadwal",
  }),
  inside("Transfer menunggu persetujuan", "Transfer Stok", "pending approve setujui", {
    page: "/stok/transfer",
    tab: "pending",
  }),
  inside("Bawaan ngorder", "Persiapan Pasar", "slow move barang nggak laku luar kota sampel", {
    page: "/stok/pasar",
    tab: "ngorder",
  }),
  inside("Jadwal Hitung Stok", "Hitung Stok", "cycle count rutin opname", {
    page: "/stok/hitung",
    tab: "jadwal",
  }),
  inside("Pindahkan stok lokasi", "Hitung Stok", "pindah semua stok gudang pasar", {
    page: "/stok/hitung",
    tab: "pindah",
  }),
  inside("Stok kelebihan", "Cocokkan Stok", "benarkan massal koreksi potong stok lebih", {
    page: "/stok/cocokkan/massal",
  }),
  inside("Kartu jahit disetor", "Jahit Tim Sendiri", "setoran penjahit gajian finishing", {
    page: "/produksi/jahit",
    tab: "setor",
  }),
  inside("CMT Full", "CMT", "vendor kirim bahan terima barang jadi", {
    page: "/produksi/vendor",
    tab: "full",
  }),
  inside("Kasbon vendor", "CMT", "utang vendor cmt", { page: "/produksi/vendor", tab: "kasbon" }),
  inside("Bahan pinjam", "Bahan", "kain pinjaman utang bahan", {
    page: "/produksi/bahan",
    tab: "pinjam",
  }),
  inside("Stok bahan", "Bahan", "sisa kain persediaan gudang", {
    page: "/produksi/bahan",
    tab: "stok",
  }),
  inside("Kalkulator HPP", "HPP", "hitung simulasi modal harga jual margin", {
    page: "/produksi/hpp",
    tab: "kalkulator",
  }),
  inside("Harga dasar HPP", "HPP", "upah jahit kancing bordir konfigurasi pengaturan ongkos", {
    page: "/produksi/hpp",
    tab: "harga-dasar",
  }),
  inside("Calon Pelanggan", "Pelanggan", "prospek customer baru", {
    page: "/penjualan/pelanggan",
    tab: "calon",
  }),
  inside("Jadwal Ngorder", "Ngorder", "trip perjalanan kalender luar kota", {
    page: "/penjualan/ngorder",
    tab: "jadwal",
  }),
  inside("Riwayat WA Massal", "WA Massal", "blast terkirim broadcast lama", {
    page: "/penjualan/wa-massal",
    tab: "history",
  }),
];
