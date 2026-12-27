import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigate = vi.fn();
const setEnabled = vi.fn();
const setPaused = vi.fn();
let kota3d = { enabled: true, paused: false };
let kotaState: Record<string, unknown> = {};
let webgl = false;

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("./webgl", () => ({ hasWebGL: () => webgl }));
vi.mock("./KotaScene", () => ({
  default: ({ onSelect, focus }: { onSelect: (k: string) => void; focus: string | null }) => (
    <button
      type="button"
      data-testid="scene"
      data-focus={focus ?? ""}
      onClick={() => onSelect("gudang")}
    >
      scene
    </button>
  ),
}));
vi.mock("../../hooks", () => ({
  useKota3d: () => ({ ...kota3d, setEnabled, setPaused }),
  useKotaData: () => kotaState,
}));
vi.mock("../tabs/AdvancedTab", () => ({ default: () => <div data-testid="advanced-tab" /> }));
vi.mock("../tabs/CustomersTab", () => ({ default: () => <div data-testid="customers-tab" /> }));
vi.mock("../tabs/ExecutiveTab", () => ({ default: () => <div data-testid="executive-tab" /> }));
vi.mock("../tabs/ForecastTab", () => ({ default: () => <div data-testid="forecast-tab" /> }));
vi.mock("../tabs/InventoryTab", () => ({ default: () => <div data-testid="inventory-tab" /> }));
vi.mock("../tabs/MarketsTab", () => ({ default: () => <div data-testid="markets-tab" /> }));
vi.mock("../tabs/OverviewTab", () => ({ default: () => <div data-testid="overview-tab" /> }));
vi.mock("../tabs/ProductionTab", () => ({ default: () => <div data-testid="production-tab" /> }));
vi.mock("../tabs/ProductsTab", () => ({ default: () => <div data-testid="products-tab" /> }));
vi.mock("../tabs/TrendsTab", () => ({ default: () => <div data-testid="trends-tab" /> }));

import KotaTab from "./KotaTab";

const DATA = {
  kpi: {
    totalRevenue: 100e6,
    totalProfit: 30e6,
    totalQty: 500,
    totalTransaksi: 200,
    totalCustomer: 120,
    aov: 500e3,
  },
  markets: [
    {
      key: "cideng",
      label: "Cideng",
      revenue: 40e6,
      profit: 16e6,
      qty: 10,
      customer: 2,
      margin: 0.4,
      days: 8,
      perDay: 5e6,
      share: 0.4,
    },
  ],
  gudang: null,
  products: [{ kode: "D-12", qty: 90 }],
  stock: {
    value: 80e6,
    sku: 30,
    critical: 2,
    low: 3,
    overstock: 4,
    dead: 1,
    daysOfInventory: 45,
    restockKode: "D-52",
    overstockKode: "D-45",
  },
  customers: { total: 120, baru: 30, langganan: 90, avgOrder: 500e3 },
  production: { batch: 3, baju: 540, hppAvg: 118e3, sellThrough: 40, modal: 60e6 },
  days: [],
  avgDaily: 3e6,
  bestDay: null,
  lastDay: null,
  quietWeekday: null,
  pendingTransfers: 0,
  tagihan: { count: 0, total: 0 },
};

beforeEach(() => {
  vi.clearAllMocks();
  kota3d = { enabled: true, paused: false };
  webgl = false;
  kotaState = {
    data: DATA,
    insights: ["Cideng paling ramai."],
    loading: false,
    error: null,
    refetch: vi.fn(),
  };
});

describe("KotaTab", () => {
  it("menampilkan angka utama sebagai teks besar", () => {
    render(<KotaTab />);
    expect(screen.getByText("Omset")).toBeInTheDocument();
    expect(screen.getByText("Rp 100,0 jt")).toBeInTheDocument();
    expect(screen.getByText("500 pcs")).toBeInTheDocument();
  });

  it("memakai versi ringan kalau HP tidak bisa 3D", () => {
    render(<KotaTab />);
    expect(screen.queryByTestId("scene")).toBeNull();
    expect(screen.getByRole("button", { name: /Lapak Cideng/ })).toBeInTheDocument();
    expect(
      screen.getByText("HP ini tidak bisa menampilkan 3D, jadi dipakai versi ringan."),
    ).toBeInTheDocument();
  });

  it("menampilkan wawasan saat belum ada bangunan dipilih", () => {
    render(<KotaTab />);
    expect(screen.getByText("Cideng paling ramai.")).toBeInTheDocument();
  });

  it("membuka isi Pasar saat lapak disentuh", async () => {
    const user = userEvent.setup();
    render(<KotaTab />);
    await user.click(screen.getByRole("button", { name: /Lapak Cideng/ }));
    expect(screen.getByRole("heading", { name: "Lapak Cideng" })).toBeInTheDocument();
    expect(screen.getByTestId("markets-tab")).toBeInTheDocument();
  });

  it("kantor bisa berpindah antara Ringkasan Bisnis dan Analisis Lanjutan", async () => {
    const user = userEvent.setup();
    render(<KotaTab />);
    await user.click(screen.getByRole("button", { name: /^Kantor/ }));
    expect(screen.getByTestId("executive-tab")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Analisis Lanjutan" }));
    expect(screen.getByTestId("advanced-tab")).toBeInTheDocument();
  });

  it("bangunan halaman lain membuka halamannya", async () => {
    const user = userEvent.setup();
    render(<KotaTab />);
    await user.click(screen.getByRole("button", { name: /^Bank/ }));
    await user.click(screen.getByRole("button", { name: "Buka BEP" }));
    expect(navigate).toHaveBeenCalledWith({ to: "/laporan/bep" });
  });

  it("sakelar 3D mematikan tampilan 3D", async () => {
    const user = userEvent.setup();
    render(<KotaTab />);
    await user.click(screen.getByRole("switch", { name: "Tampilan 3D" }));
    expect(setEnabled).toHaveBeenCalledWith(false);
  });

  it("memuat kota 3D, mendekat ke bangunan yang disentuh, lalu kembali", async () => {
    webgl = true;
    const user = userEvent.setup();
    render(<KotaTab />);
    const scene = await screen.findByTestId("scene");
    expect(scene).toHaveAttribute("data-focus", "");
    await user.click(scene);
    expect(screen.getByTestId("scene")).toHaveAttribute("data-focus", "gudang");
    const panel = screen.getByRole("region", { name: /^Detail / });
    expect(within(panel).getByTestId("inventory-tab")).toBeInTheDocument();
    expect(screen.queryByText("Yang langsung kelihatan")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Kembali" }));
    expect(screen.getByTestId("scene")).toHaveAttribute("data-focus", "");
  });

  it("tombol Jeda menghentikan animasi", async () => {
    webgl = true;
    const user = userEvent.setup();
    render(<KotaTab />);
    await screen.findByTestId("scene");
    await user.click(screen.getByRole("button", { name: "Jeda" }));
    expect(setPaused).toHaveBeenCalledWith(true);
  });

  it("tidak memuat 3D kalau sakelar mati", () => {
    webgl = true;
    kota3d = { enabled: false, paused: false };
    render(<KotaTab />);
    expect(screen.queryByTestId("scene")).toBeNull();
    expect(screen.getByRole("switch", { name: "Tampilan 3D" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("menampilkan pesan gagal dengan tombol coba lagi", () => {
    kotaState = { ...kotaState, error: new Error("x") };
    render(<KotaTab />);
    expect(screen.getByText("Gagal memuat Kota Deera.")).toBeInTheDocument();
  });
});
