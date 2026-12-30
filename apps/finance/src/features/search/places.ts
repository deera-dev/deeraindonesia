import { CREATE_WORDS, type SearchPlace } from "@deera/shared/features/search/hooks";
import { Plus, SlidersHorizontal } from "lucide-react";
import { NAV_ITEMS } from "../../shared/components/FinanceBottomNav";

const PAGE_WORDS: Record<string, string> = {
  "/": "home dashboard ringkasan perlu tindakan",
  "/gajian": "gaji upah payroll mingguan sabtu potong jahit finishing qc cmt kreatif slip",
  "/kasbon": "utang hutang pinjaman cicilan karyawan bayar",
  "/pettycash": "petty cash kas uang kecil pengeluaran isi ulang saldo belanja",
  "/karyawan": "pegawai staf tim penjahit rekening bank orang",
};

export const FINANCE_PLACES: SearchPlace[] = [
  ...NAV_ITEMS.map(({ to, label, Icon }) => ({
    id: to,
    title: label,
    detail: "Halaman",
    words: PAGE_WORDS[to] ?? "",
    Icon,
    target: { page: to },
  })),
  {
    id: "/pengaturan",
    title: "Pengaturan Tarif",
    detail: "Tarif upah semua tim",
    words: "setelan ongkos upah harga jahit potong finishing",
    Icon: SlidersHorizontal,
    target: { page: "/pengaturan" },
  },
  {
    id: "new-payroll",
    title: "Periode gajian baru",
    detail: "Gajian",
    words: `${CREATE_WORDS} gaji upah minggu`,
    Icon: Plus,
    target: { page: "/gajian", create: true },
    quick: true,
  },
  {
    id: "new-advance",
    title: "Kasbon baru",
    detail: "Kasbon",
    words: `${CREATE_WORDS} utang hutang pinjam`,
    Icon: Plus,
    target: { page: "/kasbon", create: true },
    quick: true,
  },
  {
    id: "new-petty-cash",
    title: "Catat pengeluaran kas",
    detail: "Kas",
    words: `${CREATE_WORDS} petty cash uang pengeluaran isi ulang`,
    Icon: Plus,
    target: { page: "/pettycash", create: true },
    quick: true,
  },
  {
    id: "new-employee",
    title: "Tambah karyawan",
    detail: "Karyawan",
    words: `${CREATE_WORDS} pegawai staf`,
    Icon: Plus,
    target: { page: "/karyawan", create: true },
  },
];
