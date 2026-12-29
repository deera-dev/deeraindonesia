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
    { kode: "D-02-SFN", detail: "Perkiraan permintaan 20 pcs, stok 2 pcs — sarankan order 25 pcs" },
  ],
  biggestRisk: [
    { kode: "D-05-ABC", category: "Stok Tidak Bergerak", detail: "Belum pernah terjual" },
    { kode: "D-09-XYZ", category: "Margin Negatif", detail: "-5,2% (jual rugi)" },
  ],
  insights: [
    "Persentase keuntungan keseluruhan saat ini 24,0%.",
    "5 produk teratas menyumbang 62.1% dari total penjualan.",
  ],
  recommendations: [
    "Restock produk: D-04-CTN.",
    "Evaluasi harga/modal produk yang terjual rugi: D-09-XYZ.",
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
    deadStockCount: 2,
    criticalStockCount: 1,
    totalInventoryValue: 20000000,
    daysOfInventory: 45,
  },
  quickActionsPrioritized: {
    tinggi: [
      {
        label: "1 produk perlu segera ditambah stoknya.",
        detail: "Termasuk: D-04-CTN.",
        to: { section: "inventory", focus: "saran-restock" },
      },
      {
        label: "1 produk terjual di bawah harga modal (rugi).",
        detail: null,
        to: { section: "advanced", focus: "risiko-keuntungan" },
      },
    ],
    sedang: [
      {
        label: "3 produk stoknya mulai menipis.",
        detail: null,
        to: { section: "inventory", focus: "stok-kurang" },
      },
    ],
    rendah: [
      {
        label: "Penjualan naik 25% dibanding bulan sebelumnya.",
        detail: null,
        to: { section: "trends" },
      },
    ],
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
  "-5,2% (jual rugi)",
  "1 produk perlu segera ditambah stoknya.",
  "1 produk terjual di bawah harga modal (rugi).",
  "1 produk",
  "2 perlu dicek",
  "2 produk",
  "24%",
  "24%",
  "3 produk stoknya mulai menipis.",
  "5 produk teratas menyumbang 62.1% dari total penjualan.",
  "5",
  "5",
  "6%",
  "8",
  "Cukup untuk sekitar 45 hari penjualan, jika penjualan tetap seperti sekarang.",
  "D-02-SFN",
  "D-05-ABC · Stok Tidak Bergerak",
  "D-09-XYZ · Margin Negatif",
  "Evaluasi harga/modal produk yang terjual rugi: D-09-XYZ.",
  "Keuntungan sekitar Rp 680.000 · 15 pcs terjual",
  "Naik 25%",
  "Penjualan naik 25% dibanding bulan sebelumnya.",
  "Perkiraan permintaan 20 pcs, stok 2 pcs — sarankan order 25 pcs",
  "Persentase keuntungan keseluruhan saat ini 24,0%.",
  "Restock produk: D-04-CTN.",
  "Rp 1,2 jt",
  "Rp 20,0 jt",
  "Rp 3,0 jt",
  "Rp 5,0 jt",
  "Termasuk: D-04-CTN.",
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
    expect(screen.getByText("1 produk perlu segera ditambah stoknya.")).toBeInTheDocument();
    expect(screen.getByText("Termasuk: D-04-CTN.")).toBeInTheDocument();
    expect(screen.getByText("Prioritas Sedang")).toBeInTheDocument();
    expect(screen.getByText("3 produk stoknya mulai menipis.")).toBeInTheDocument();
    expect(screen.getByText("Prioritas Rendah")).toBeInTheDocument();
    expect(screen.getByText("Penjualan naik 25% dibanding bulan sebelumnya.")).toBeInTheDocument();
  });

  it("Tindakan Prioritas kosong semua -> pesan 'kondisi bisnis sedang baik', BUKAN section kosong", () => {
    vi.mocked(useAnalyticsExecutive).mockReturnValue({
      ...BASE,
      quickActionsPrioritized: EMPTY_QUICK_ACTIONS,
    } as never);
    renderOpened();
    expect(screen.getByText("Kondisi bisnis Anda sedang baik.")).toBeInTheDocument();
    expect(
      screen.getByText("Tidak ada tindakan mendesak yang perlu dilakukan saat ini."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Prioritas Tinggi")).not.toBeInTheDocument();
  });

  it("hanya menampilkan grup prioritas yang punya isi (mis. hanya Sedang, tanpa Tinggi/Rendah)", () => {
    vi.mocked(useAnalyticsExecutive).mockReturnValue({
      ...BASE,
      quickActionsPrioritized: {
        tinggi: [],
        sedang: [
          {
            label: "2 produk lama belum terjual.",
            detail: null,
            to: { section: "inventory", focus: "stok-tidak-bergerak" },
          },
        ],
        rendah: [],
      },
    } as never);
    renderOpened();
    expect(screen.queryByText("Prioritas Tinggi")).not.toBeInTheDocument();
    expect(screen.getByText("Prioritas Sedang")).toBeInTheDocument();
    expect(screen.queryByText("Prioritas Rendah")).not.toBeInTheDocument();
  });

  it("renders Risiko Terbesar (dulu Biggest Risk)", () => {
    renderOpened();
    expect(screen.getByText("Risiko Terbesar")).toBeInTheDocument();
    expect(screen.getByText("D-05-ABC · Stok Tidak Bergerak")).toBeInTheDocument();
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
    expect(screen.getByText("Restock produk: D-04-CTN.")).toBeInTheDocument();
  });

  it("renders Prediksi Singkat sebagai 1 kartu naratif (BUKAN 3 KpiCard terpisah)", () => {
    renderOpened();
    expect(screen.getByText("Prediksi Singkat")).toBeInTheDocument();
    expect(screen.getByText("Perkiraan Berikutnya")).toBeInTheDocument();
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
      ...BASE.quickActionsPrioritized.tinggi,
      ...BASE.quickActionsPrioritized.sedang,
      ...BASE.quickActionsPrioritized.rendah,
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
