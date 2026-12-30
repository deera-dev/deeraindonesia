import { describe, expect, it } from "vitest";
import {
  EXECUTIVE_INSIGHT_MAX,
  EXECUTIVE_OPPORTUNITY_LIMIT,
  EXECUTIVE_RISK_LIMIT,
} from "./constants";
import type { CodeFacts } from "./stockSchema";
import {
  buildBepHarian,
  buildBiggestOpportunity,
  buildBiggestRisk,
  buildBusinessHealth,
  buildExecutiveInsights,
  buildRecommendations,
  classifyMarginHealth,
  classifyReturnRateHealth,
  classifyRevenueTrendHealth,
  dateRangeForDays,
  daysUntil,
  defaultDateRange,
  fmtDate,
  fmtDecimal,
  fmtNumber,
  fmtPct1,
  fmtPercent,
  fmtPeriode,
  fmtRp,
  fmtRpCompact,
  fmtRpShort,
  fullWeeks,
  localDateStr,
  periodeTitle,
  trendDirection,
} from "./utils";

const fact = (kode: string, over: Partial<CodeFacts> = {}): CodeFacts => ({
  kode,
  left: 20,
  at: { gudang: 20, cideng: 0, tegalgubug: 0 },
  onTrip: 0,
  age: 100,
  sold90: 0,
  sold30: 0,
  soldAt: { cideng: 0, tegalgubug: 0 },
  perDay: 0,
  idleDays: 40,
  notYetAt: [],
  state: "idle",
  ...over,
});

describe("fmtRp", () => {
  it("formats integer", () => {
    expect(fmtRp(105000)).toBe("Rp 105.000");
  });
  it("handles null/undefined/0", () => {
    expect(fmtRp(null)).toBe("Rp 0");
    expect(fmtRp(undefined)).toBe("Rp 0");
    expect(fmtRp(0)).toBe("Rp 0");
  });
  it("has no decimals", () => {
    expect(fmtRp(95718666.667)).toBe("Rp 95.718.667");
  });
});

describe("fmtRpCompact", () => {
  it.each([
    [0, "0"],
    [750, "750"],
    [500_000, "500 rb"],
    [2_500_000, "2,5 jt"],
    [20_000_000, "20 jt"],
    [-37_500_000, "-37,5 jt"],
    [1_250_000_000, "1,25 M"],
  ])("%s is %s", (value, text) => {
    expect(fmtRpCompact(value)).toBe(text);
  });
});

describe("periodeTitle", () => {
  it("names both ends of a week, and only the day otherwise", () => {
    expect(periodeTitle("2026-11-30", "week")).toBe("30 Nov sampai 06 Des");
    expect(periodeTitle("2026-11-30", "day")).toBe("30 Nov");
  });
});

describe("fmtRpShort", () => {
  it("formats billions with M suffix", () => {
    expect(fmtRpShort(1_400_000_000)).toBe("Rp 1,4 M");
  });
  it("formats millions with jt suffix", () => {
    expect(fmtRpShort(145_600_000)).toBe("Rp 145,6 jt");
  });
  it("formats small numbers via fmtRp", () => {
    expect(fmtRpShort(50000)).toBe("Rp 50.000");
  });
  it("formats negative numbers with leading minus", () => {
    expect(fmtRpShort(-2_000_000)).toBe("-Rp 2,0 jt");
  });
  it("handles 0/null", () => {
    expect(fmtRpShort(0)).toBe("Rp 0");
    expect(fmtRpShort(null)).toBe("Rp 0");
  });
});

describe("fmtNumber", () => {
  it("formats with Indonesian thousands separator", () => {
    expect(fmtNumber(12345)).toBe("12.345");
  });
  it("handles null/undefined", () => {
    expect(fmtNumber(null)).toBe("0");
    expect(fmtNumber(undefined)).toBe("0");
  });
  it("rounds forecast decimals to whole pieces", () => {
    expect(fmtNumber(229.584)).toBe("230");
  });
});

describe("fmtPercent", () => {
  it("formats a 0..1 ratio as percent with 1 decimal", () => {
    expect(fmtPercent(0.456)).toBe("45,6%");
  });
  it("formats negative ratio (margin negatif) apa adanya, tidak dikosongkan", () => {
    expect(fmtPercent(-0.1)).toBe("-10%");
  });
  it("handles null/undefined as 0%", () => {
    expect(fmtPercent(null)).toBe("0%");
    expect(fmtPercent(undefined)).toBe("0%");
  });
});

describe("fmtDecimal", () => {
  it("formats with default 2 max fraction digits", () => {
    expect(fmtDecimal(3.14159)).toBe("3,14");
  });
  it("formats with custom max fraction digits", () => {
    expect(fmtDecimal(3.14159, 1)).toBe("3,1");
  });
  it("does not pad trailing zeros", () => {
    expect(fmtDecimal(5)).toBe("5");
  });
  it("handles null/undefined as 0", () => {
    expect(fmtDecimal(null)).toBe("0");
  });
});

describe("fmtDate", () => {
  it("returns - for falsy", () => {
    expect(fmtDate(null)).toBe("-");
    expect(fmtDate("")).toBe("-");
  });
  it("returns formatted Indonesian date", () => {
    const result = fmtDate("2024-01-15");
    expect(result).toMatch(/2024/);
  });
});

describe("fmtPeriode", () => {
  it("returns - for falsy periode", () => {
    expect(fmtPeriode(null, "day")).toBe("-");
  });
  it("formats day granularity as day+month", () => {
    const result = fmtPeriode("2024-03-15", "day");
    expect(result).toMatch(/15/);
    expect(result).toMatch(/Mar/);
  });
  it("formats month granularity as month+2digit year", () => {
    const result = fmtPeriode("2024-03-01", "month");
    expect(result).toMatch(/Mar/);
    expect(result).toMatch(/24/);
  });
  it("formats year granularity as year only", () => {
    const result = fmtPeriode("2024-01-01", "year");
    expect(result).toMatch(/2024/);
  });
  it("falls back to day-style format for unknown granularity (e.g. week)", () => {
    const result = fmtPeriode("2024-03-15", "week");
    expect(result).toMatch(/15/);
  });
});

describe("localDateStr", () => {
  it("formats a Date to YYYY-MM-DD using local time (not UTC)", () => {
    const d = new Date(2024, 0, 5);
    expect(localDateStr(d)).toBe("2024-01-05");
  });
  it("pads single-digit month/day", () => {
    const d = new Date(2024, 8, 3);
    expect(localDateStr(d)).toBe("2024-09-03");
  });
});

describe("defaultDateRange", () => {
  it("returns a 30-day range ending today (DEFAULT_RANGE_DAYS)", () => {
    const today = new Date(2024, 5, 30);
    const { fromDate, toDate } = defaultDateRange(today);
    expect(toDate).toBe("2024-06-30");
    expect(fromDate).toBe("2024-06-01");
  });

  it("adalah wrapper tipis di atas dateRangeForDays(DEFAULT_RANGE_DAYS)", () => {
    const today = new Date(2024, 5, 30);
    expect(defaultDateRange(today)).toEqual(dateRangeForDays(30, today));
  });
});

describe("dateRangeForDays", () => {
  it("7 hari: rentang 7 hari terakhir termasuk hari ini", () => {
    const today = new Date(2024, 5, 30);
    const { fromDate, toDate } = dateRangeForDays(7, today);
    expect(toDate).toBe("2024-06-30");
    expect(fromDate).toBe("2024-06-24");
  });

  it("1 hari: fromDate sama dengan toDate", () => {
    const today = new Date(2024, 5, 30);
    const { fromDate, toDate } = dateRangeForDays(1, today);
    expect(fromDate).toBe(toDate);
    expect(toDate).toBe("2024-06-30");
  });

  it("365 hari: melewati batas tahun kalender dengan benar", () => {
    const today = new Date(2024, 5, 30);
    const { fromDate, toDate } = dateRangeForDays(365, today);
    expect(toDate).toBe("2024-06-30");
    expect(fromDate).toBe("2023-07-02");
  });

  it("default parameter today() dipakai kalau today tidak diberikan (tidak melempar error)", () => {
    expect(() => dateRangeForDays(30)).not.toThrow();
  });
});

describe("fmtPct1", () => {
  it("menambah suffix % tanpa kalkulasi apa pun (input SUDAH persen, mis. 45.2 = 45,2%)", () => {
    expect(fmtPct1(45.2)).toBe("45.2%");
    expect(fmtPct1(0)).toBe("0%");
  });
});

describe("classifyMarginHealth", () => {
  it("hijau kalau margin >= EXECUTIVE_MARGIN_HEALTHY_PCT (20%)", () => {
    expect(classifyMarginHealth(0.25)).toBe("green");
    expect(classifyMarginHealth(0.2)).toBe("green");
  });
  it("kuning kalau margin >= EXECUTIVE_MARGIN_WARNING_PCT (10%) tapi < 20%", () => {
    expect(classifyMarginHealth(0.15)).toBe("yellow");
    expect(classifyMarginHealth(0.1)).toBe("yellow");
  });
  it("merah kalau margin < 10%", () => {
    expect(classifyMarginHealth(0.05)).toBe("red");
    expect(classifyMarginHealth(null)).toBe("red");
  });
});

describe("classifyReturnRateHealth", () => {
  it("merah kalau return rate >= EXECUTIVE_RETURN_RATE_RISK (5%)", () => {
    expect(classifyReturnRateHealth(0.06)).toBe("red");
    expect(classifyReturnRateHealth(0.05)).toBe("red");
  });
  it("kuning kalau return rate >= EXECUTIVE_RETURN_RATE_WARNING (3%) tapi < 5%", () => {
    expect(classifyReturnRateHealth(0.04)).toBe("yellow");
    expect(classifyReturnRateHealth(0.03)).toBe("yellow");
  });
  it("hijau kalau return rate < 3%", () => {
    expect(classifyReturnRateHealth(0.01)).toBe("green");
    expect(classifyReturnRateHealth(0)).toBe("green");
  });
});

describe("classifyRevenueTrendHealth", () => {
  it("kuning (netral, BUKAN hijau/merah) kalau pctChange null — histori belum cukup", () => {
    expect(classifyRevenueTrendHealth(null)).toBe("yellow");
  });
  it("hijau kalau pctChange positif", () => {
    expect(classifyRevenueTrendHealth(12)).toBe("green");
  });
  it("merah kalau pctChange negatif", () => {
    expect(classifyRevenueTrendHealth(-8)).toBe("red");
  });
  it("kuning kalau pctChange persis 0 (stabil)", () => {
    expect(classifyRevenueTrendHealth(0)).toBe("yellow");
  });
});

describe("buildBusinessHealth", () => {
  it("momPctChange null -> item pertama 'Data belum cukup', status kuning", () => {
    const items = buildBusinessHealth({
      momPctChange: null,
      overallMarginPct: 0.2,
      returnRate: 0.01,
      idleCount: 0,
      slowCount: 0,
    });
    expect(items[0]).toEqual({
      status: "yellow",
      label: "Penjualan (Bulan ke Bulan)",
      detail: "Data belum cukup (perlu 2 bulan penuh riwayat)",
    });
  });
  it("momPctChange positif -> 'Naik X%', status hijau", () => {
    const items = buildBusinessHealth({
      momPctChange: 10,
      overallMarginPct: 0.2,
      returnRate: 0.01,
      idleCount: 0,
      slowCount: 0,
    });
    expect(items[0]).toEqual({
      status: "green",
      label: "Penjualan (Bulan ke Bulan)",
      detail: "Naik 10%",
    });
  });
  it("momPctChange negatif -> 'Turun X%' (nilai absolut), status merah", () => {
    const items = buildBusinessHealth({
      momPctChange: -7,
      overallMarginPct: 0.2,
      returnRate: 0.01,
      idleCount: 0,
      slowCount: 0,
    });
    expect(items[0]).toEqual({
      status: "red",
      label: "Penjualan (Bulan ke Bulan)",
      detail: "Turun 7%",
    });
  });
  it("SELALU menyertakan 3 item dasar (Penjualan Bulan ke Bulan, Status Keuntungan, Tingkat Retur) minimal", () => {
    const items = buildBusinessHealth({
      momPctChange: 5,
      overallMarginPct: 0.2,
      returnRate: 0.01,
      idleCount: 0,
      slowCount: 0,
    });
    expect(items).toHaveLength(3);
    expect(items.map((i) => i.label)).toEqual([
      "Penjualan (Bulan ke Bulan)",
      "Status Keuntungan",
      "Tingkat Retur",
    ]);
  });
  it("idleCount > 0 -> tambah item Lama Nggak Laku (kuning)", () => {
    const items = buildBusinessHealth({
      momPctChange: 5,
      overallMarginPct: 0.2,
      returnRate: 0.01,
      idleCount: 3,
      slowCount: 0,
    });
    expect(items).toHaveLength(4);
    expect(items[3]).toEqual({
      status: "yellow",
      label: "Lama Nggak Laku",
      detail: "3 kode, 30 hari lebih nggak ada yang beli",
    });
  });
  it("slowCount > 0 -> tambah item Stok Berlebih (kuning)", () => {
    const items = buildBusinessHealth({
      momPctChange: 5,
      overallMarginPct: 0.2,
      returnRate: 0.01,
      idleCount: 0,
      slowCount: 2,
    });
    expect(items).toHaveLength(4);
    expect(items[3]).toEqual({
      status: "yellow",
      label: "Stok Berlebih",
      detail: "2 kode lakunya pelan, sisanya cukup buat setengah tahun lebih",
    });
  });
  it("idleCount=0 DAN slowCount=0 -> TIDAK ada item tambahan (tetap 3)", () => {
    const items = buildBusinessHealth({
      momPctChange: 5,
      overallMarginPct: 0.2,
      returnRate: 0.01,
      idleCount: 0,
      slowCount: 0,
    });
    expect(items).toHaveLength(3);
  });
});

describe("buildBiggestOpportunity", () => {
  it("nawarin bikin ulang modelnya, bukan nambah stok kodenya", () => {
    expect(
      buildBiggestOpportunity([
        fact("D-01-OSK", { sold90: 120, left: 3 }),
        fact("D-02-SFN", { sold90: 80, left: 0 }),
      ]),
    ).toEqual([
      {
        kode: "D-01-OSK",
        detail: "Laku 120 pcs dalam 90 hari, sisa 3. Modelnya bisa dibikin lagi pakai bahan lain.",
      },
      {
        kode: "D-02-SFN",
        detail:
          "Laku 80 pcs dalam 90 hari, udah habis. Modelnya bisa dibikin lagi pakai bahan lain.",
      },
    ]);
  });

  it("dibatasi EXECUTIVE_OPPORTUNITY_LIMIT, kosong tetap kosong", () => {
    const many = Array.from({ length: 8 }, (_, i) => fact(`D-${i}`));
    expect(buildBiggestOpportunity(many)).toHaveLength(EXECUTIVE_OPPORTUNITY_LIMIT);
    expect(buildBiggestOpportunity([])).toEqual([]);
  });
});

describe("buildBiggestRisk", () => {
  const atLoss = [{ kode: "D-09-XYZ", price: 90_000, cost: 95_000, qty: 3 }];
  const idle = [fact("D-05-ABC", { left: 8 }), fact("D-06-DEF", { idleDays: null, left: 30 })];

  it("kejual rugi dulu, lalu yang lama nggak laku dari sisa terbanyak", () => {
    expect(buildBiggestRisk({ idle, atLoss })).toEqual([
      {
        kode: "D-09-XYZ",
        category: "Kejual Rugi",
        detail: "Jual rata-rata Rp 90.000, modal Rp 95.000",
      },
      {
        kode: "D-06-DEF",
        category: "Lama Nggak Laku",
        detail: "Belum pernah laku, sisa 30 pcs",
      },
      {
        kode: "D-05-ABC",
        category: "Lama Nggak Laku",
        detail: "40 hari nggak laku, sisa 8 pcs",
      },
    ]);
  });

  it("dibatasi EXECUTIVE_RISK_LIMIT, kosong tetap kosong", () => {
    const many = Array.from({ length: 8 }, (_, i) => fact(`D-${i}`));
    expect(buildBiggestRisk({ idle: many, atLoss: [] })).toHaveLength(EXECUTIVE_RISK_LIMIT);
    expect(buildBiggestRisk({ idle: [], atLoss: [] })).toEqual([]);
  });
});

describe("buildExecutiveInsights", () => {
  const fullContext = {
    overview: {
      quickInsight: {
        pasarTerbaik: { location: "cideng", value: 700000 },
        produkTerlaris: { kode: "D-01-OSK", value: 20 },
      },
    },
    advanced: {
      periodComparison: {
        mom: { currentRevenue: 5000000, previousRevenue: 4000000, pctChange: 25 },
      },
      kpi: { overallMarginPct: 0.24, returnRate: 0.06, returnRevenueImpact: 150000 },
      revenueConcentration: { top5Pct: 62.1 },
      newVsReturning: { newRevenue: 1000000, returningRevenue: 2000000 },
    },
    idleCount: 2,
    forecast: { revenueForecast: { history: [{ periode: "2024-03-25", value: 100 }], es: 120 } },
  };

  it("dengan SELURUH kondisi terpenuhi, hasil <= EXECUTIVE_INSIGHT_MAX", () => {
    const insights = buildExecutiveInsights(fullContext);
    expect(insights.length).toBeLessThanOrEqual(EXECUTIVE_INSIGHT_MAX);
    expect(insights.length).toBeGreaterThan(5);
  });

  it("insight Persentase Keuntungan Keseluruhan SELALU disertakan (tidak butuh syarat data)", () => {
    const insights = buildExecutiveInsights(fullContext);
    expect(insights.some((i) => i.includes("Persentase keuntungan keseluruhan saat ini"))).toBe(
      true,
    );
  });

  it("insight 5 Produk Teratas Menyumbang SELALU disertakan", () => {
    const insights = buildExecutiveInsights(fullContext);
    expect(insights.some((i) => i.includes("5 produk teratas menyumbang"))).toBe(true);
  });

  it("insight MoM HANYA muncul kalau periodComparison.mom ada", () => {
    const withMom = buildExecutiveInsights(fullContext);
    expect(withMom.some((i) => i.includes("Penjualan bulan lalu naik"))).toBe(true);

    const withoutMom = buildExecutiveInsights({
      ...fullContext,
      advanced: { ...fullContext.advanced, periodComparison: { mom: null } },
    });
    expect(withoutMom.some((i) => i.includes("Penjualan bulan lalu"))).toBe(false);
  });

  it("insight MoM tidak bilang 'stabil 0%' kalau bulan sebelumnya belum ada penjualan", () => {
    const insights = buildExecutiveInsights({
      ...fullContext,
      advanced: {
        ...fullContext.advanced,
        periodComparison: { mom: { pctChange: 0, previousRevenue: 0, currentRevenue: 24000000 } },
      },
    });
    const mom = insights.find((i) => i.includes("Penjualan bulan lalu"));
    expect(mom).toContain("belum bisa dibandingkan");
    expect(mom).not.toContain("stabil");
  });

  it("insight Lama Nggak Laku HANYA muncul kalau count > 0", () => {
    const withDead = buildExecutiveInsights(fullContext);
    expect(withDead.some((i) => i.includes("30 hari lebih nggak laku"))).toBe(true);

    const withoutDead = buildExecutiveInsights({
      ...fullContext,
      idleCount: 0,
    });
    expect(withoutDead.some((i) => i.includes("30 hari lebih nggak laku"))).toBe(false);
  });

  it("insight Tingkat Retur HANYA muncul kalau >= EXECUTIVE_RETURN_RATE_WARNING", () => {
    const withHighReturn = buildExecutiveInsights(fullContext);
    expect(withHighReturn.some((i) => i.includes("Tingkat retur"))).toBe(true);

    const withLowReturn = buildExecutiveInsights({
      ...fullContext,
      advanced: { ...fullContext.advanced, kpi: { ...fullContext.advanced.kpi, returnRate: 0.01 } },
    });
    expect(withLowReturn.some((i) => i.includes("Tingkat retur"))).toBe(false);
  });

  it("insight Forecast Trend HANYA muncul kalau es & histori tersedia (bukan mengarang)", () => {
    const withForecast = buildExecutiveInsights(fullContext);
    expect(withForecast.some((i) => i.includes("Perkiraan penjualan minggu berikutnya"))).toBe(
      true,
    );

    const withoutForecast = buildExecutiveInsights({
      ...fullContext,
      forecast: { revenueForecast: { history: [], es: null } },
    });
    expect(withoutForecast.some((i) => i.includes("Perkiraan penjualan minggu berikutnya"))).toBe(
      false,
    );
  });

  it("insight New vs Returning HANYA muncul kalau total revenue pelanggan bernama > 0", () => {
    const withRevenue = buildExecutiveInsights(fullContext);
    expect(withRevenue.some((i) => i.includes("pelanggan baru"))).toBe(true);

    const withoutRevenue = buildExecutiveInsights({
      ...fullContext,
      advanced: { ...fullContext.advanced, newVsReturning: { newRevenue: 0, returningRevenue: 0 } },
    });
    expect(withoutRevenue.some((i) => i.includes("pelanggan baru"))).toBe(false);
  });

  it("konteks minimal (SEMUA kondisi opsional kosong/null) -> hanya 2 insight yang SELALU ada", () => {
    const minimal = buildExecutiveInsights({
      overview: { quickInsight: { pasarTerbaik: null, produkTerlaris: null } },
      advanced: {
        periodComparison: { mom: null },
        kpi: { overallMarginPct: 0, returnRate: 0, returnRevenueImpact: 0 },
        revenueConcentration: { top5Pct: 0 },
        newVsReturning: { newRevenue: 0, returningRevenue: 0 },
      },
      idleCount: 0,
      forecast: { revenueForecast: { history: [], es: null } },
    });
    expect(minimal).toHaveLength(2);
  });
});

describe("buildRecommendations", () => {
  const EMPTY = { marketConcentration: [], atLoss: [], piledUp: [], toRemake: [] };

  it("model laris dibikin lagi pakai bahan lain, sampai 3 kode", () => {
    const toRemake = ["A", "B", "C", "D"].map((k) => fact(k));
    expect(buildRecommendations({ ...EMPTY, toRemake })).toEqual([
      "Model laris yang mau habis, bisa dibikin lagi pakai bahan lain: A, B, C, dan lainnya.",
    ]);
  });

  it("model yang numpuk jangan dibikin ulang dulu, sisa terbanyak duluan", () => {
    const piledUp = [fact("A", { left: 10 }), fact("B", { left: 90 })];
    expect(buildRecommendations({ ...EMPTY, piledUp })).toEqual([
      "Model ini jangan dibikin ulang dulu, lakunya pelan: B, A.",
    ]);
  });

  it("kejual rugi disuruh cek harga", () => {
    const atLoss = [{ kode: "D-09-XYZ", price: 1, cost: 2, qty: 1 }];
    expect(buildRecommendations({ ...EMPTY, atLoss })).toEqual([
      "Cek lagi harga jual atau HPP kode yang kejual rugi: D-09-XYZ.",
    ]);
  });

  it("fokus promosi ke cabang kontribusi tertinggi (pakai LOCATION_LABELS)", () => {
    const marketConcentration = [
      { location: "gudang", value: 1000000, pct: 40 },
      { location: "cideng", value: 3000000, pct: 60 },
    ];
    expect(buildRecommendations({ ...EMPTY, marketConcentration })).toEqual([
      "Fokuskan promosi di cabang Cideng (kontribusi penjualan tertinggi, 60%).",
    ]);
  });

  it("semua kosong -> hasil kosong", () => {
    expect(buildRecommendations(EMPTY)).toEqual([]);
  });
});

describe("trendDirection (diekspor sejak redesign 2026-07)", () => {
  it("null kalau es null atau histori kosong", () => {
    expect(trendDirection([], 100)).toBeNull();
    expect(trendDirection([{ periode: "2024-01-01", value: 10 }], null)).toBeNull();
  });
  it("'naik' kalau es > titik histori terakhir", () => {
    expect(trendDirection([{ periode: "2024-01-01", value: 10 }], 15)).toBe("naik");
  });
  it("'turun' kalau es < titik histori terakhir", () => {
    expect(trendDirection([{ periode: "2024-01-01", value: 10 }], 5)).toBe("turun");
  });
  it("'stabil' kalau es === titik histori terakhir", () => {
    expect(trendDirection([{ periode: "2024-01-01", value: 10 }], 10)).toBe("stabil");
  });
});

describe("fullWeeks", () => {
  // Wednesday, Dec 30, 2026
  const today = new Date(2026, 11, 30, 12);

  it("minggu yang masih jalan nggak dihitung, awalnya mundur ke Senin", () => {
    expect(fullWeeks({ fromDate: "2026-11-11", toDate: "2026-12-30" }, today)).toEqual({
      fromDate: "2026-11-09",
      toDate: "2026-12-27",
    });
  });

  it("periode pendek tetap dapat 4 minggu penuh", () => {
    expect(fullWeeks({ fromDate: "2026-12-24", toDate: "2026-12-30" }, today)).toEqual({
      fromDate: "2026-11-30",
      toDate: "2026-12-27",
    });
  });

  it("hari Minggu yang belum selesai belum menutup minggunya", () => {
    const sunday = new Date(2026, 11, 27, 9);
    expect(fullWeeks({ fromDate: "2026-11-02", toDate: "2026-12-27" }, sunday).toDate).toBe(
      "2026-12-20",
    );
  });

  it("periode lama berhenti di Minggu terakhirnya", () => {
    expect(fullWeeks({ fromDate: "2026-06-01", toDate: "2026-07-31" }, today)).toEqual({
      fromDate: "2026-06-01",
      toDate: "2026-07-26",
    });
  });
});

function localIso(d) {
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
}

describe("daysUntil", () => {
  it("mengembalikan 0 untuk tanggal hari ini", () => {
    const today = new Date();
    expect(daysUntil(localIso(today))).toBe(0);
  });

  it("mengembalikan angka positif untuk tanggal di masa depan", () => {
    const future = new Date();
    future.setDate(future.getDate() + 10);
    expect(daysUntil(localIso(future))).toBe(10);
  });

  it("mengembalikan angka negatif untuk tanggal yang sudah lewat", () => {
    const past = new Date();
    past.setDate(past.getDate() - 5);
    expect(daysUntil(localIso(past))).toBe(-5);
  });
});

describe("buildBepHarian", () => {
  const src = {
    days: [
      { tanggal: "2026-12-03", location: "cideng", revenue: 9e6, profit: 3e6 },
      { tanggal: "2026-12-07", location: "cideng", revenue: 1e6, profit: 100e3 },
      { tanggal: "2026-12-04", location: "tegalgubug", revenue: 20e6, profit: 5e6 },
      { tanggal: "2026-12-05", location: "gudang", revenue: 5e6, profit: 1e6 },
    ],
    biaya: [
      { lokasi: "cideng", transport_per_trip: 200e3, sewa_lapak_per_tahun: 0 },
      { lokasi: "tegalgubug", transport_per_trip: 0, sewa_lapak_per_tahun: 0 },
    ],
  };
  const out = buildBepHarian(src as never);

  it("memakai biaya pasar tersimpan dan menghitung hari rugi", () => {
    expect(out.cideng).toEqual({
      biayaPerHari: 200e3,
      omsetBep: 200e3 / (3.1e6 / 10e6),
      hariJualan: 2,
      hariRugi: 1,
      labaBersih: 3.1e6 - 400e3,
      pakaiBawaan: false,
    });
  });

  it("memakai biaya bawaan kalau biaya pasar belum diatur, dan Gudang tidak dihitung", () => {
    expect(out.tegalgubug.pakaiBawaan).toBe(true);
    expect(out.tegalgubug.biayaPerHari).toBeGreaterThan(1.25e6);
    expect(out.gudang).toBeUndefined();
  });

  it("tanpa data menghasilkan objek kosong", () => {
    expect(buildBepHarian(undefined)).toEqual({});
  });
});
