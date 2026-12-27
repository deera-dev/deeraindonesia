import type { KotaData } from "../../utils";
import { fmtHariTanggal, fmtNumber, fmtPercent, fmtRpShort } from "../../utils";

export type KotaAction = { label: string; tab?: string; to?: string };

export interface KotaSpot {
  key: string;
  name: string;
  value: string;
  tone: "lime" | "sky" | "peach" | "lilac";
  title: string;
  meta: string;
  fields: [string, string][];
  say: string;
  actions: KotaAction[];
}

const pcs = (n: number) => `${fmtNumber(n)} pcs`;

function pasarSpot(d: KotaData, i: number): KotaSpot | null {
  const m = d.markets[i];
  if (!m) return null;
  const best = [...d.markets].sort((a, b) => b.profit - a.profit)[0];
  return {
    key: `pasar:${m.key}`,
    name: `Lapak ${m.label}`,
    value: fmtRpShort(m.revenue),
    tone: i === 0 ? "peach" : "lime",
    title: `Lapak ${m.label}`,
    meta: m.days > 0 ? `${fmtNumber(m.days)} hari jualan` : "Belum ada hari jualan",
    fields: [
      ["Omset", fmtRpShort(m.revenue)],
      ["Laba kotor", fmtRpShort(m.profit)],
      ["Margin", fmtPercent(m.margin)],
      ["Per hari jualan", fmtRpShort(m.perDay)],
      ["Terjual", pcs(m.qty)],
      ["Pembeli", fmtNumber(m.customer)],
      ...(m.bep
        ? ([
            ["BEP per hari", fmtRpShort(m.bep.omsetBep)],
            ["Hari rugi", `${fmtNumber(m.bep.hariRugi)} dari ${fmtNumber(m.bep.hariJualan)}`],
            ["Biaya pasar per hari", fmtRpShort(m.bep.biayaPerHari)],
            ["Laba setelah biaya", fmtRpShort(m.bep.labaBersih)],
          ] as [string, string][])
        : []),
    ],
    say: [
      m.revenue === 0
        ? "Belum ada penjualan di periode ini."
        : m.bep && m.bep.hariRugi > 0
          ? `${fmtNumber(m.bep.hariRugi)} hari jualan belum menutup biaya lapak dan transport.`
          : best?.key === m.key
            ? "Penyumbang laba terbesar di periode ini."
            : `Bagian omset ${fmtPercent(m.share)} dari semua lokasi.`,
      m.bep && d.bepPakaiBawaan
        ? "Biaya pasar masih angka bawaan, bisa diatur di halaman BEP."
        : "",
    ]
      .filter(Boolean)
      .join(" "),
    actions: [{ label: "Buka Pasar", tab: "markets" }],
  };
}

export function kotaSpots(d: KotaData): KotaSpot[] {
  const list: (KotaSpot | null)[] = [
    pasarSpot(d, 0),
    pasarSpot(d, 1),
    pasarSpot(d, 2),
    {
      key: "gudang",
      name: "Gudang",
      value: `stok ${fmtRpShort(d.stock.value)}`,
      tone: "peach",
      title: "Gudang",
      meta: "Nilai stok semua lokasi, dihitung dari HPP",
      fields: [
        ["Nilai stok", fmtRpShort(d.stock.value)],
        ["Produk ada stok", fmtNumber(d.stock.sku)],
        ["Stok kritis", fmtNumber(d.stock.critical)],
        ["Stok numpuk", fmtNumber(d.stock.overstock)],
        ["Omset Gudang", fmtRpShort(d.gudang?.revenue ?? 0)],
        ["Cukup untuk", `${fmtNumber(d.stock.daysOfInventory)} hari`],
      ],
      say: d.stock.restockKode
        ? `${d.stock.restockKode} paling perlu ditambah stoknya.`
        : "Belum ada produk yang perlu ditambah stoknya.",
      actions: [{ label: "Buka Persediaan", tab: "inventory" }],
    },
    ...d.products.map<KotaSpot>((p, i) => ({
      key: `produk:${i}`,
      name: `Gedung ${p.kode}`,
      value: pcs(p.qty),
      tone: i === 0 ? "lime" : "sky",
      title: p.kode,
      meta: `Produk terlaris nomor ${i + 1}`,
      fields: [
        ["Terjual", pcs(p.qty)],
        ["Peringkat", `${i + 1} dari ${d.products.length}`],
      ],
      say:
        i === 0
          ? "Gedung tertinggi di kota, paling laku di periode ini."
          : "Masuk lima produk terlaris.",
      actions: [{ label: "Buka Produk", tab: "products" }],
    })),
    {
      key: "pelanggan",
      name: "Rumah pelanggan",
      value: fmtNumber(d.customers.total),
      tone: "sky",
      title: "Rumah pelanggan",
      meta: "Pembeli yang tercatat namanya",
      fields: [
        ["Pembeli", fmtNumber(d.customers.total)],
        ["Pembeli baru", fmtNumber(d.customers.baru)],
        ["Langganan", fmtNumber(d.customers.langganan)],
        ["Rata-rata belanja", fmtRpShort(d.customers.avgOrder)],
      ],
      say:
        d.customers.total > 0
          ? `${fmtPercent(d.customers.langganan / d.customers.total)} pembeli belanja lagi.`
          : "Belum ada pembeli tercatat di periode ini.",
      actions: [{ label: "Buka Pelanggan", tab: "customers" }],
    },
    {
      key: "produksi",
      name: "Potong dan jahit",
      value: `${fmtNumber(d.production.batch)} batch`,
      tone: "lilac",
      title: "Ruang potong dan jahit",
      meta: "Produksi di periode ini",
      fields: [
        ["Batch", fmtNumber(d.production.batch)],
        ["Baju dibuat", pcs(d.production.baju)],
        ["HPP rata-rata", fmtRpShort(d.production.hppAvg)],
        ["Sudah laku", `${fmtNumber(d.production.sellThrough)}%`],
      ],
      say:
        d.production.batch > 0
          ? `Modal produksi ${fmtRpShort(d.production.modal)}.`
          : "Belum ada batch di periode ini.",
      actions: [{ label: "Buka Produksi", tab: "production" }],
    },
    {
      key: "tren",
      name: "Garis tren omset",
      value: `${fmtRpShort(d.avgDaily)} per hari`,
      tone: "lime",
      title: "Garis tren omset",
      meta: "Rata-rata 7 hari, melayang di atas kota",
      fields: [
        ["Rata-rata per hari", fmtRpShort(d.avgDaily)],
        ["Hari terbaik", fmtHariTanggal(d.bestDay?.periode)],
        ["Omset terbaik", fmtRpShort(d.bestDay?.revenue ?? 0)],
        ["Hari terakhir", fmtRpShort(d.lastDay?.revenue ?? 0)],
      ],
      say: d.quietWeekday
        ? `Hari paling sepi rata-rata ${d.quietWeekday}.`
        : "Data harian belum cukup untuk melihat pola hari.",
      actions: [{ label: "Buka Tren", tab: "trends" }],
    },
    {
      key: "donat",
      name: "Bagian omset",
      value: `${fmtNumber(d.markets.length + (d.gudang ? 1 : 0))} lokasi`,
      tone: "peach",
      title: "Bagian omset per lokasi",
      meta: `Dari total ${fmtRpShort(d.kpi.totalRevenue)}`,
      fields: [...(d.gudang ? [d.gudang] : []), ...d.markets].map<[string, string]>((m) => [
        m.label,
        fmtPercent(m.share),
      ]),
      say: `${fmtNumber(d.kpi.totalTransaksi)} transaksi di periode ini.`,
      actions: [{ label: "Buka Ringkasan Penjualan", tab: "overview" }],
    },
    {
      key: "kiriman",
      name: "Truk kiriman",
      value: `${fmtNumber(d.pendingTransfers)} menunggu`,
      tone: "sky",
      title: "Truk kiriman stok",
      meta: "Surat jalan antar lokasi",
      fields: [["Menunggu disetujui", fmtNumber(d.pendingTransfers)]],
      say:
        d.pendingTransfers > 0
          ? "Setujui kiriman supaya stok di lapak tidak kosong."
          : "Tidak ada kiriman yang menunggu.",
      actions: [{ label: "Buka Transfer", to: "/stok/transfer" }],
    },
    {
      key: "kantor",
      name: "Kantor",
      value: fmtRpShort(d.kpi.totalProfit),
      tone: "lilac",
      title: "Kantor",
      meta: "Kondisi bisnis dan analisis",
      fields: [
        ["Omset", fmtRpShort(d.kpi.totalRevenue)],
        ["Laba kotor", fmtRpShort(d.kpi.totalProfit)],
        ["Terjual", pcs(d.kpi.totalQty)],
        ["Transaksi", fmtNumber(d.kpi.totalTransaksi)],
      ],
      say: "Masalah, peluang, dan langkah berikutnya ada di Ringkasan Bisnis.",
      actions: [
        { label: "Ringkasan Bisnis", tab: "executive" },
        { label: "Analisis Lanjutan", tab: "advanced" },
      ],
    },
    {
      key: "keuangan",
      name: "Bank",
      value: `${fmtNumber(d.tagihan.count)} tagihan`,
      tone: "lime",
      title: "Bank",
      meta: "Tagihan bahan, BEP, dan keuangan",
      fields: [
        ["Tagihan jatuh tempo", fmtNumber(d.tagihan.count)],
        ["Total tagihan", fmtRpShort(d.tagihan.total)],
        ["Hari pasar rugi", fmtNumber(d.hariRugiTotal)],
      ],
      say:
        d.tagihan.count > 0
          ? "Ada tagihan bahan yang jatuh tempo di periode ini."
          : "Tidak ada tagihan jatuh tempo di periode ini.",
      actions: [
        { label: "Buka BEP", to: "/laporan/bep" },
        { label: "Buka Keuangan", to: "/laporan/keuangan" },
      ],
    },
    {
      key: "prakiraan",
      name: "Papan prakiraan",
      value: "Ke depan",
      tone: "sky",
      title: "Papan prakiraan",
      meta: "Perkiraan penjualan dan stok ke depan",
      fields: [["Rata-rata per hari", fmtRpShort(d.avgDaily)]],
      say: "Perkiraan omset dan saran tambah stok ada di Prediksi Penjualan.",
      actions: [{ label: "Buka Prediksi", tab: "forecast" }],
    },
    {
      key: "katalog",
      name: "Etalase katalog",
      value: "Pengunjung",
      tone: "peach",
      title: "Etalase katalog",
      meta: "Pengunjung katalog online",
      fields: [],
      say: "Berapa orang melihat katalog dan produk apa yang paling sering dibuka.",
      actions: [{ label: "Buka Pengunjung Katalog", to: "/laporan/katalog" }],
    },
    {
      key: "riwayat",
      name: "Arsip",
      value: "Riwayat",
      tone: "lilac",
      title: "Arsip",
      meta: "Riwayat perubahan data",
      fields: [],
      say: "Catatan siapa mengubah produk, stok, transfer, dan produksi.",
      actions: [{ label: "Buka Riwayat Perubahan", to: "/laporan/riwayat" }],
    },
  ];
  return list.filter((s): s is KotaSpot => s !== null);
}

export function areaOf(key: string): string {
  return key.startsWith("produk:") ? "produk" : key;
}

export function firstSpotKey(spots: KotaSpot[]): string {
  return spots.find((s) => s.key.startsWith("pasar:"))?.key ?? spots[0]?.key ?? "kantor";
}
