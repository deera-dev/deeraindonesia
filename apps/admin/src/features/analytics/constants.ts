export const DEFAULT_RANGE_DAYS = 30;

export const TREND_GRANULARITIES = [
  { value: "day", label: "Harian" },
  { value: "week", label: "Mingguan" },
  { value: "month", label: "Bulanan" },
  { value: "year", label: "Tahunan" },
];

export interface AnalyticsTabItem {
  key: string;
  label: string;
  description: string;
}

export interface AnalyticsSectionGroup {
  key: string;
  label: string;
  items: AnalyticsTabItem[];
}

export const ANALYTICS_SECTION_GROUPS: AnalyticsSectionGroup[] = [
  {
    key: "ringkasan",
    label: "Ringkasan",
    items: [
      {
        key: "executive",
        label: "Ringkasan Bisnis",
        description: "Kondisi bisnis Anda hari ini: masalah, peluang, dan langkah berikutnya.",
      },
      {
        key: "overview",
        label: "Ringkasan Penjualan",
        description: "Total penjualan, keuntungan, dan pelanggan pada periode yang dipilih.",
      },
    ],
  },
  {
    key: "penjualan",
    label: "Penjualan",
    items: [
      {
        key: "trends",
        label: "Tren Penjualan",
        description: "Grafik naik-turun penjualan dari waktu ke waktu.",
      },
      {
        key: "markets",
        label: "Pasar",
        description: "Perbandingan performa tiap cabang/lokasi penjualan.",
      },
      {
        key: "customers",
        label: "Pelanggan",
        description: "Pelanggan paling berkontribusi dan pola belanja mereka.",
      },
    ],
  },
  {
    key: "produk",
    label: "Produk & Stok",
    items: [
      {
        key: "products",
        label: "Produk",
        description: "Produk paling laris, paling untung, dan pergerakan stoknya.",
      },
      {
        key: "inventory",
        label: "Persediaan",
        description: "Kesehatan stok: mana yang lancar, mau habis, atau lama nggak laku.",
      },
      {
        key: "production",
        label: "Produksi",
        description: "Biaya produksi per batch, pemakaian bahan, dan seberapa laku hasil produksi.",
      },
    ],
  },
  {
    key: "prediksi",
    label: "Prediksi",
    items: [
      {
        key: "forecast",
        label: "Prediksi Penjualan",
        description:
          "Perkiraan penjualan seminggu ke depan dari penjualan minggu-minggu sebelumnya.",
      },
      {
        key: "advanced",
        label: "Analisis Lanjutan",
        description: "Analisis mendalam untuk yang ingin menggali lebih jauh.",
      },
    ],
  },
];

export const DEFAULT_ANALYTICS_SECTION = "executive";

export const FOCUS = {
  deadStock: "stok-tidak-bergerak",
  atLoss: "kejual-rugi",
  marginRisk: "risiko-keuntungan",
};

export const TOP_PRODUCT_TREND_LIMIT = 5;

export const PRODUCTS_LEADERBOARD_LIMIT = 10;

export const LOW_STOCK_COVER_DAYS = 7;

export const MARKET_DETAIL_PRODUCT_LIMIT = 5;

export const DATE_PRESETS = [
  { key: "7d", label: "7 Hari", days: 7 },
  { key: "30d", label: "30 Hari", days: 30 },
  { key: "1y", label: "1 Tahun", days: 365 },
  { key: "custom", label: "Pilih tanggal", days: null },
];

export const DEFAULT_DATE_PRESET = "30d";

export const CUSTOMERS_LEADERBOARD_LIMIT = 10;

export const CUSTOMERS_RANKING_LIMIT = 50;

export const ADVANCED_GROWTH_LIMIT = 5;
export const ADVANCED_CONTRIBUTION_LIMIT = 10;

export const ADVANCED_PARETO_ITEMS_LIMIT = 50;

export const CRITICAL_COVER_DAYS = 3;
export const OVERSTOCK_COVER_DAYS = 60;
export const DEAD_STOCK_DAYS = 30;
export const RESTOCK_TARGET_DAYS = 30;

export const INVENTORY_DEAD_STOCK_LIMIT = 20;
export const INVENTORY_LIST_LIMIT = 10;
export const INVENTORY_RISK_LIMIT = 15;

export const FORECAST_GRANULARITY_DEFAULT = "week";

export const FORECAST_ALPHA_DEFAULT = 0.3;

export const FORECAST_LOOKBACK_PERIODS_DEFAULT = 8;

export const FORECAST_RESTOCK_HORIZON_PERIODS_DEFAULT = 2;

export const FORECAST_PRODUCT_DEMAND_LIMIT = 5;
export const FORECAST_RESTOCK_LIMIT = 10;

export const EXECUTIVE_MARGIN_HEALTHY_PCT = 0.2;
export const EXECUTIVE_MARGIN_WARNING_PCT = 0.1;
export const EXECUTIVE_RETURN_RATE_WARNING = 0.03;
export const EXECUTIVE_RETURN_RATE_RISK = 0.05;

export const EXECUTIVE_OPPORTUNITY_LIMIT = 5;
export const EXECUTIVE_RISK_LIMIT = 5;

export const EXECUTIVE_INSIGHT_MAX = 10;

export const FORECAST_MIN_WEEKS = 4;

export const PRODUCTION_LOW_SELL_THROUGH_PCT = 20;
