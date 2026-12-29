import type { FoundRecord, SearchGroup, SearchItem } from "@deera/shared/features/search/hooks";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import {
  ArrowLeftRight,
  Calculator,
  CalendarDays,
  ClipboardList,
  Handshake,
  Layers,
  type LucideIcon,
  MessageCircle,
  Scissors,
  Shirt,
  Store,
  Truck,
  User,
  UserPlus,
} from "lucide-react";

type ItemPart = Pick<SearchItem, "target"> & { badge?: string | null };

interface Kind {
  label: string;
  Icon: LucideIcon;
  open: (record: FoundRecord) => ItemPart;
}

const TRANSFER_STATUS: Record<string, string> = {
  pending: "Menunggu",
  approved: "Disetujui",
  rejected: "Ditolak",
};
const PLAN_STATUS: Record<string, string> = {
  rencana: "Rencana",
  sampel: "Sampel",
  siap: "Siap potong",
  potong: "Dipotong",
  rejected: "Ditolak",
};
const CMT_STATUS: Record<string, string> = {
  dikirim: "Dikirim",
  setor: "Disetor",
  selesai: "Selesai",
  batal: "Batal",
};
const SHOP_STATUS: Record<string, string> = { sudah: "Sudah didatangi" };
const SEWING_STATUS: Record<string, string> = { penjahit: "Di penjahit", setor: "Disetor" };

const KINDS: Record<string, Kind> = {
  customer: {
    label: "Pelanggan",
    Icon: User,
    open: (r) => ({ target: { page: "/penjualan/pelanggan", open: r.id } }),
  },
  lead: {
    label: "Calon pelanggan",
    Icon: UserPlus,
    open: (r) => ({ target: { page: "/penjualan/pelanggan", tab: "calon", open: r.id } }),
  },
  shop: {
    label: "Toko Ngorder",
    Icon: Store,
    open: (r) => ({
      badge: SHOP_STATUS[r.status ?? ""],
      target: { page: "/penjualan/ngorder", tab: "peta", open: r.id },
    }),
  },
  trip: {
    label: "Jadwal Ngorder",
    Icon: CalendarDays,
    open: (r) => ({ target: { page: "/penjualan/ngorder", tab: "jadwal", open: r.id } }),
  },
  transfer: {
    label: "Transfer stok",
    Icon: ArrowLeftRight,
    open: (r) => ({
      badge: TRANSFER_STATUS[r.status ?? ""],
      target: {
        page: "/stok/transfer",
        tab: r.status ?? undefined,
        date: r.date ? localDateStr(new Date(r.date)) : undefined,
        open: r.id,
      },
    }),
  },
  shipment: {
    label: "Kiriman ekspedisi",
    Icon: Truck,
    open: (r) => ({ target: { page: "/stok/ekspedisi", date: r.date ?? undefined, open: r.id } }),
  },
  batch: {
    label: "Batch produksi",
    Icon: Scissors,
    open: (r) => ({ target: { page: "/produksi/batch", q: r.title, open: r.id } }),
  },
  plan: {
    label: "Rencana & sampel",
    Icon: ClipboardList,
    open: (r) => ({
      badge: PLAN_STATUS[r.status ?? ""],
      target: { page: "/produksi/rencana", open: r.id },
    }),
  },
  sewing: {
    label: "Kartu jahit",
    Icon: Shirt,
    open: (r) => ({
      badge: SEWING_STATUS[r.status ?? ""],
      target: { page: "/produksi/jahit", tab: r.status ?? undefined, q: r.title },
    }),
  },
  cmt: {
    label: "Kiriman CMT",
    Icon: Handshake,
    open: (r) => ({
      badge: CMT_STATUS[r.status ?? ""],
      target: { page: "/produksi/vendor", tab: "jahit", open: r.id },
    }),
  },
  cmtFabric: {
    label: "CMT Full, bahan dikirim",
    Icon: Handshake,
    open: (r) => ({ target: { page: "/produksi/vendor", tab: "full", open: r.id } }),
  },
  cmtFinished: {
    label: "CMT Full, barang jadi",
    Icon: Handshake,
    open: (r) => ({ target: { page: "/produksi/vendor", tab: "full-barang", open: r.id } }),
  },
  fabric: {
    label: "Pembelian bahan",
    Icon: Layers,
    open: (r) => ({ target: { page: "/produksi/bahan", tab: "pembelian", q: r.title } }),
  },
  borrowedFabric: {
    label: "Bahan pinjam",
    Icon: Layers,
    open: (r) => ({ target: { page: "/produksi/bahan", tab: "pinjam", q: r.title } }),
  },
  cost: {
    label: "HPP",
    Icon: Calculator,
    open: (r) => ({ target: { page: "/produksi/hpp", tab: "template", q: r.title } }),
  },
  campaign: {
    label: "WA Massal",
    Icon: MessageCircle,
    open: (r) => ({ target: { page: "/penjualan/wa-massal", tab: "history", open: r.id } }),
  },
};

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

function toItem(record: FoundRecord, kind: Kind): SearchItem {
  return {
    key: `${record.kind}-${record.id}`,
    title: record.title,
    detail: [record.detail, record.date && fmtDate(record.date)].filter(Boolean).join(" · "),
    Icon: kind.Icon,
    ...kind.open(record),
  };
}

export function groupRecords(records: FoundRecord[]): SearchGroup[] {
  return Object.entries(KINDS)
    .map(([key, kind]) => ({
      key,
      label: kind.label,
      items: records.filter((r) => r.kind === key).map((r) => toItem(r, kind)),
    }))
    .filter((group) => group.items.length > 0);
}
