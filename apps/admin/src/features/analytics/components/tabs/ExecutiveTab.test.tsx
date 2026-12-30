import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../hooks", () => ({
  useAnalyticsExecutive: vi.fn(),
}));

import { useAnalyticsExecutive } from "../../hooks";
import ExecutiveTab from "./ExecutiveTab";

const BASE = {
  kpi: {
    revenue: 5000000,
    profit: 1200000,
    marginPct: 0.24,
    growthMomPct: 25,
    customer: 5,
    transaksi: 8,
    repeatCustomer: 5,
  },
  businessHealth: [
    { status: "green", label: "Penjualan (Bulan ke Bulan)", detail: "Naik 25%" },
    { status: "yellow", label: "Status Keuntungan", detail: "24%" },
    { status: "red", label: "Tingkat Retur", detail: "6%" },
  ],
  bestProduct: { kode: "D-01-OSK", value: 20 },
  bestCustomer: { pelangganId: "p1", nama: "BUDI", value: 2000000 },
  bestMarket: { location: "cideng", value: 700000 },
  biggestOpportunity: [
    {
      kode: "D-02-SFN",
      detail: "Laku 80 pcs dalam 90 hari, sisa 2. Modelnya bisa dibikin lagi pakai bahan lain.",
    },
  ],
  biggestRisk: [
    { kode: "D-05-ABC", category: "Lama Nggak Laku", detail: "40 hari nggak laku, sisa 8 pcs" },
    {
      kode: "D-09-XYZ",
      category: "Kejual Rugi",
      detail: "Jual rata-rata Rp 90.000, modal Rp 95.000",
    },
  ],
  insights: [
    "Persentase keuntungan keseluruhan saat ini 24,0%.",
    "5 produk teratas menyumbang 62.1% dari total penjualan.",
  ],
  recommendations: [
    "Model ini jangan dibikin ulang dulu, lakunya pelan: D-04-CTN.",
    "Cek lagi harga jual atau HPP kode yang kejual rugi: D-09-XYZ.",
  ],
  forecastSummary: {
    meta: {
      granularity: "week",
      historyBucketCount: 8,
      alpha: 0.3,
      lookbackPeriods: 8,
      nextPeriodeLabel: "2024-04-01",
    },
    revenue: {
      history: [{ periode: "2024-03-25", value: 3000000 }],
      ma: 2800000,
      wma: 2900000,
      es: 2950000,
    },
    profit: {
      history: [{ periode: "2024-03-25", value: 700000 }],
      ma: 650000,
      wma: 670000,
      es: 680000,
    },
    sales: { history: [{ periode: "2024-03-25", value: 15 }], ma: 14, wma: 14.5, es: 14.8 },
  },
  inventorySummary: {
    totalInventoryValue: 20000000,
    daysOfInventory: 45,
  },
  stock: {
    actions: {
      tinggi: [
        {
          label: "2 kode numpuk di Gudang dan lakunya pelan, bawa ngorder.",
          detail: "D-04-CTN (sisa 40), D-07-CTN (sisa 30).",
          action: "Bawa ngorder",
          to: { page: "/stok/pasar", tab: "ngorder" },
        },
        {
          label: "1 kode kejual di bawah modal, cek harganya.",
          detail: "D-09-XYZ (jual Rp 90.000, modal Rp 95.000).",
          action: "Lihat daftar",
          to: { section: "inventory", focus: "kejual-rugi" },
        },
      ],
      sedang: [
        {
          label: "3 kode masih numpuk di Gudang, bawa ke Cideng.",
          detail: "Di sana tinggal dikit: D-10-ABC (12 pcs).",
          action: "Siapin barang",
          to: { page: "/stok/pasar", tab: "cideng" },
        },
      ],
      rendah: [
        {
          label: "1 model laris udah mau habis, bisa dibikin lagi pakai bahan lain.",
          detail: "D-02-SFN (laku 80, sisa 2). Sisanya nggak usah didiskon.",
          action: "Bikin rencana",
          to: { page: "/produksi/rencana", create: true },
        },
      ],
    },
    error: null,
    refetch: vi.fn(),
  },
  loading: false,
};

const EMPTY_QUICK_ACTIONS = {
  tinggi: [] as unknown[],
  sedang: [] as unknown[],
  rendah: [] as unknown[],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAnalyticsExecutive).mockReturnValue(BASE as never);
});

const onOpen = vi.fn();

function renderTab() {
  return render(<ExecutiveTab onOpen={onOpen} />);
}

function renderOpened() {
  const view = renderTab();
  for (const b of screen.queryAllByRole("button", { expanded: false })) fireEvent.click(b);
  return view;
}

const SHOWN = [
  "+25%",
  "1 kode kejual di bawah modal, cek harganya.",
  "1 model laris udah mau habis, bisa dibikin lagi pakai bahan lain.",
  "1 produk",
  "2 kode numpuk di Gudang dan lakunya pelan, bawa ngorder.",
  "2 perlu dicek",
  "2 produk",
  "24%",
  "24%",
  "3 kode masih numpuk di Gudang, bawa ke Cideng.",
  "40 hari nggak laku, sisa 8 pcs",
  "5 produk teratas menyumbang 62.1% dari total penjualan.",
  "5",
  "5",
  "6%",
  "8",
  "Di sana tinggal dikit: D-10-ABC (12 pcs).",
  "Cek lagi harga jual atau HPP kode yang kejual rugi: D-09-XYZ.",
  "Cukup untuk sekitar 45 hari penjualan, jika penjualan tetap seperti sekarang.",
  "D-02-SFN",
  "D-02-SFN (laku 80, sisa 2). Sisanya nggak usah didiskon.",
  "D-04-CTN (sisa 40), D-07-CTN (sisa 30).",
  "D-05-ABC · Lama Nggak Laku",
  "D-09-XYZ (jual Rp 90.000, modal Rp 95.000).",
  "D-09-XYZ · Kejual Rugi",
  "Dari stok sekarang dan penjualan 90 hari terakhir di semua pasar, nggak ikut saringan di atas.",
  "Jual rata-rata Rp 90.000, modal Rp 95.000",
  "Keuntungan sekitar Rp 680.000 · 15 pcs terjual",
  "Laku 80 pcs dalam 90 hari, sisa 2. Modelnya bisa dibikin lagi pakai bahan lain.",
  "Model ini jangan dibikin ulang dulu, lakunya pelan: D-04-CTN.",
  "Naik 25%",
  "Persentase keuntungan keseluruhan saat ini 24,0%.",
  "Rp 1,2 jt",
  "Rp 20,0 jt",
  "Rp 3,0 jt",
  "Rp 5,0 jt",
].sort();

describe("ExecutiveTab (Ringkasan Bisnis, redesign 2026-07)", () => {
  it("shows skeleton loading state", () => {
    vi.mocked(useAnalyticsExecutive).mockReturnValue({ ...BASE, loading: true } as never);
    const { container } = renderOpened();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("shows ErrorState (Bahasa Indonesia) with retry when error present", () => {
    const refetch = vi.fn();
    vi.mocked(useAnalyticsExecutive).mockReturnValue({
      ...BASE,
      error: new Error("gagal"),
      refetch,
    } as never);
    renderOpened();
    expect(screen.getByText("Gagal memuat Ringkasan Bisnis.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("renders 4 kartu KPI utama dengan istilah sederhana (bukan 7 seperti sebelum redesign)", () => {
    renderOpened();
    expect(screen.getByText("Total Penjualan")).toBeInTheDocument();
    expect(screen.getByText("Keuntungan")).toBeInTheDocument();
    expect(screen.getByText("% Untung")).toBeInTheDocument();
    expect(screen.getByText("Naik per Bulan")).toBeInTheDocument();
    expect(screen.getByText("+25%")).toBeInTheDocument();
  });

  it("setiap kartu KPI utama punya hint penjelasan istilah (owner tidak perlu bertanya 'ini angka apa')", () => {
    renderOpened();
    expect(screen.getByText("Total nilai seluruh penjualan.")).toBeInTheDocument();
    expect(screen.getByText("Total keuntungan setelah dikurangi modal.")).toBeInTheDocument();
  });

  it("Pelanggan/Transaksi/Pelanggan Ulang terlipat di Angka lainnya, tampil setelah dibuka", () => {
    renderTab();
    expect(screen.queryByText("Pelanggan Ulang")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Angka lainnya" }));
    expect(screen.getByText("Pelanggan Ulang")).toBeInTheDocument();
  });

  it("kpi.growthMomPct null -> 'Data belum cukup' (BUKAN 0%/NaN)", () => {
    vi.mocked(useAnalyticsExecutive).mockReturnValue({
      ...BASE,
      kpi: { ...BASE.kpi, growthMomPct: null },
    } as never);
    renderOpened();
    expect(screen.getByText("Data belum cukup")).toBeInTheDocument();
  });

  it("renders Kesehatan Bisnis tanpa paragraf penjelasan", () => {
    renderOpened();
    expect(screen.getByText("Kesehatan Bisnis")).toBeInTheDocument();
    expect(screen.queryByText(/hijau berarti sehat/)).toBeNull();
    expect(screen.getByText("Naik 25%")).toBeInTheDocument();
  });

  it("renders Tindakan Prioritas terkelompok Tinggi/Sedang/Rendah", () => {
    renderOpened();
    expect(screen.getByText("Tindakan Prioritas")).toBeInTheDocument();
    expect(screen.getByText("Prioritas Tinggi")).toBeInTheDocument();
    expect(screen.getByText("D-04-CTN (sisa 40), D-07-CTN (sisa 30).")).toBeInTheDocument();
    expect(screen.getByText("Bawa ngorder")).toBeInTheDocument();
    expect(screen.getByText("Prioritas Sedang")).toBeInTheDocument();
    expect(screen.getByText("Prioritas Rendah")).toBeInTheDocument();
  });

  it("Tindakan Prioritas kosong semua -> pesan kalau barangnya lancar, BUKAN section kosong", () => {
    vi.mocked(useAnalyticsExecutive).mockReturnValue({
      ...BASE,
      stock: { ...BASE.stock, actions: EMPTY_QUICK_ACTIONS },
    } as never);
    renderOpened();
    expect(screen.getByText("Barangnya lagi lancar semua.")).toBeInTheDocument();
    expect(screen.queryByText("Prioritas Tinggi")).not.toBeInTheDocument();
  });

  it("data stok gagal dibaca: bilang gagal dan bisa diulang, bukan bilang semuanya lancar", () => {
    const refetch = vi.fn();
    vi.mocked(useAnalyticsExecutive).mockReturnValue({
      ...BASE,
      biggestRisk: [],
      biggestOpportunity: [],
      stock: { actions: EMPTY_QUICK_ACTIONS, error: new Error("gagal"), refetch },
    } as never);
    renderOpened();
    expect(screen.queryByText("Barangnya lagi lancar semua.")).not.toBeInTheDocument();
    expect(screen.getAllByText("Data stoknya belum kebaca.")).toHaveLength(2);
    expect(screen.getByText("Rp 5,0 jt")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("says that zeros may be wrong when some reports could not be read, and still shows the rest", () => {
    const refetch = vi.fn();
    vi.mocked(useAnalyticsExecutive).mockReturnValue({
      ...BASE,
      incomplete: true,
      refetch,
    } as never);
    renderOpened();
    expect(screen.getByText(/Sebagian data belum kebaca/)).toBeInTheDocument();
    expect(screen.getByText("Rp 5,0 jt")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("hanya menampilkan grup prioritas yang punya isi (mis. hanya Sedang, tanpa Tinggi/Rendah)", () => {
    vi.mocked(useAnalyticsExecutive).mockReturnValue({
      ...BASE,
      stock: { ...BASE.stock, actions: { ...BASE.stock.actions, tinggi: [], rendah: [] } },
    } as never);
    renderOpened();
    expect(screen.queryByText("Prioritas Tinggi")).not.toBeInTheDocument();
    expect(screen.getByText("Prioritas Sedang")).toBeInTheDocument();
    expect(screen.queryByText("Prioritas Rendah")).not.toBeInTheDocument();
  });

  it("renders Risiko Terbesar (dulu Biggest Risk)", () => {
    renderOpened();
    expect(screen.getByText("Risiko Terbesar")).toBeInTheDocument();
    expect(screen.getByText("D-05-ABC · Lama Nggak Laku")).toBeInTheDocument();
  });

  it("renders Peluang Terbesar (dulu Biggest Opportunity)", () => {
    renderOpened();
    expect(screen.getByText("Peluang Terbesar")).toBeInTheDocument();
    expect(screen.getByText("D-02-SFN")).toBeInTheDocument();
  });

  it("TIDAK render 'Performa Terbaik' (dihapus 2026-07 — duplikat 1:1 dengan Sorotan di Ringkasan Penjualan)", () => {
    renderOpened();
    expect(screen.queryByText("Performa Terbaik")).not.toBeInTheDocument();
    expect(screen.queryByText("Produk Terbaik")).not.toBeInTheDocument();
    expect(screen.queryByText("Pelanggan Terbaik")).not.toBeInTheDocument();
  });

  it("renders Insight Bisnis sebagai daftar teks", () => {
    renderOpened();
    expect(screen.getByText("Insight Bisnis")).toBeInTheDocument();
    expect(
      screen.getByText("Persentase keuntungan keseluruhan saat ini 24,0%."),
    ).toBeInTheDocument();
  });

  it("renders Rekomendasi", () => {
    renderOpened();
    expect(screen.getByText("Rekomendasi")).toBeInTheDocument();
    expect(screen.getByText(/jangan dibikin ulang dulu/)).toBeInTheDocument();
  });

  it("renders Prediksi Singkat sebagai 1 kartu naratif (BUKAN 3 KpiCard terpisah)", () => {
    renderOpened();
    expect(screen.getByText("Prediksi Singkat")).toBeInTheDocument();
    expect(screen.getByText("Perkiraan penjualan seminggu")).toBeInTheDocument();
    expect(screen.getByText(/Keuntungan sekitar/)).toBeInTheDocument();
  });

  it("Prediksi Singkat: data belum cukup -> pesan eksplisit, BUKAN 0/kosong", () => {
    vi.mocked(useAnalyticsExecutive).mockReturnValue({
      ...BASE,
      forecastSummary: {
        meta: {
          granularity: "week",
          historyBucketCount: 0,
          alpha: 0.3,
          lookbackPeriods: 8,
          nextPeriodeLabel: null,
        },
        revenue: { history: [], ma: null, wma: null, es: null },
        profit: { history: [], ma: null, wma: null, es: null },
        sales: { history: [], ma: null, wma: null, es: null },
      },
    } as never);
    renderOpened();
    expect(
      screen.getByText("Riwayat penjualan belum cukup panjang untuk membuat perkiraan."),
    ).toBeInTheDocument();
  });

  it("renders Ringkasan Persediaan sebagai 1 kartu naratif, TIDAK mengulang angka dead/critical stock (sudah ada di Tindakan Prioritas)", () => {
    renderOpened();
    expect(screen.getByText("Ringkasan Persediaan")).toBeInTheDocument();
    expect(screen.getByText("Nilai & Ketahanan Stok")).toBeInTheDocument();
    expect(screen.getByText(/Cukup untuk sekitar 45 hari/)).toBeInTheDocument();
  });

  it("judul bagian tanpa paragraf penjelasan", () => {
    renderOpened();
    expect(screen.queryByText(/Angka paling penting pada periode/)).toBeNull();
  });

  it("no ellipsis/truncate/overflow-hidden anywhere in rendered output", () => {
    const { container } = renderOpened();
    const offenders = Array.from(container.querySelectorAll("*")).filter((el) =>
      ["truncate", "whitespace-nowrap", "overflow-hidden"].some((cls) =>
        el.className?.toString().includes(cls),
      ),
    );
    expect(offenders).toHaveLength(0);
  });

  it("urutan: dua angka besar, Tindakan Prioritas, sisanya terlipat", () => {
    const { container } = renderTab();
    const text = container.textContent ?? "";
    const order = ["Total Penjualan", "Keuntungan", "Tindakan Prioritas", "Angka lainnya"];
    expect(order.map((t) => text.indexOf(t))).toEqual(
      order.map((t) => text.indexOf(t)).sort((a, b) => a - b),
    );
    expect(screen.getAllByRole("button", { expanded: false })).toHaveLength(8);
  });

  it("setiap tindakan bisa ditap dan menuju bagian yang memuat daftarnya", () => {
    renderTab();
    const actions = [
      ...BASE.stock.actions.tinggi,
      ...BASE.stock.actions.sedang,
      ...BASE.stock.actions.rendah,
    ];
    for (const action of actions) {
      fireEvent.click(
        screen.getByRole("button", {
          name: new RegExp(`^${action.label.replace(/[.()%]/g, "\\$&")}`),
        }),
      );
      expect(onOpen).toHaveBeenLastCalledWith(action.to);
    }
  });

  it("angkanya sama dengan sebelum tata letak baru", () => {
    const { container } = renderOpened();
    const shown = [...container.querySelectorAll("*")]
      .filter((el) => el.children.length === 0)
      .map((el) => el.textContent ?? "")
      .filter((t) => /\d/.test(t))
      .sort();
    expect(shown).toEqual(SHOWN);
  });
});
