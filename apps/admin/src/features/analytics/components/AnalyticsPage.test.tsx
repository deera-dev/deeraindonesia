import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/components/AdminBottomNav", () => ({
  default: () => <div data-testid="bottom-nav" />,
}));
vi.mock("../../../shared/components/AdminSidebar", () => ({
  default: () => <div data-testid="sidebar" />,
}));
vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("../../../shared/components/GroupChips", () => ({
  default: () => <nav data-testid="group-chips" />,
}));
vi.mock("./GlobalFilterBar", () => ({ default: () => <div data-testid="filter-bar" /> }));
vi.mock("./tabs/OverviewTab", () => ({
  default: () => <div data-testid="overview-tab">OverviewTabContent</div>,
}));
vi.mock("./tabs/ProductsTab", () => ({
  default: () => <div data-testid="products-tab">ProductsTabContent</div>,
}));
vi.mock("./tabs/MarketsTab", () => ({
  default: () => <div data-testid="markets-tab">MarketsTabContent</div>,
}));
vi.mock("./tabs/TrendsTab", () => ({
  default: () => <div data-testid="trends-tab">TrendsTabContent</div>,
}));
vi.mock("./tabs/CustomersTab", () => ({
  default: () => <div data-testid="customers-tab">CustomersTabContent</div>,
}));
vi.mock("./tabs/AdvancedTab", () => ({
  default: () => <div data-testid="advanced-tab">AdvancedTabContent</div>,
}));
vi.mock("./tabs/InventoryTab", () => ({
  default: ({ focus }) => (
    <div data-testid="inventory-tab">
      <div id="stok-kurang">{focus ?? "tanpa fokus"}</div>
    </div>
  ),
}));
vi.mock("./tabs/ForecastTab", () => ({
  default: () => <div data-testid="forecast-tab">ForecastTabContent</div>,
}));
vi.mock("./tabs/ExecutiveTab", () => ({
  default: ({ onOpen }) => (
    <div data-testid="executive-tab">
      <button type="button" onClick={() => onOpen({ section: "inventory", focus: "stok-kurang" })}>
        Stok menipis
      </button>
      <button type="button" onClick={() => onOpen({ page: "/stok/pasar", tab: "ngorder" })}>
        Bawa ngorder
      </button>
    </div>
  ),
}));

const navigate = vi.hoisted(() => vi.fn());
const setTarget = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("@deera/shared/features/search/hooks", () => ({ useSearchDialog: () => ({ setTarget }) }));

import AnalyticsPage from "./AnalyticsPage";

beforeEach(() => vi.clearAllMocks());

const GROUP_OF = {
  "Ringkasan Bisnis": "Ringkasan",
  "Ringkasan Penjualan": "Ringkasan",
  "Tren Penjualan": "Penjualan",
  Pasar: "Penjualan",
  Pelanggan: "Penjualan",
  Produk: "Produk & Stok",
  Persediaan: "Produk & Stok",
  "Prediksi Penjualan": "Prediksi",
  "Analisis Lanjutan": "Prediksi",
};

async function switchTo(user, label) {
  await user.click(screen.getByRole("tab", { name: GROUP_OF[label] }));
  await user.click(screen.getByRole("button", { name: label }));
}

describe("AnalyticsPage", () => {
  it("renders page title (Bahasa Indonesia, redesign 2026-07)", () => {
    render(<AnalyticsPage />);
    expect(screen.getByText("Dasbor")).toBeInTheDocument();
  });

  it("renders GlobalFilterBar", () => {
    render(<AnalyticsPage />);
    expect(screen.getByTestId("filter-bar")).toBeInTheDocument();
  });

  it("menampilkan Ringkasan Bisnis (Executive) sebagai halaman DEFAULT (redesign: beranda, bukan lagi overview)", () => {
    render(<AnalyticsPage />);
    expect(screen.getByTestId("executive-tab")).toBeInTheDocument();
    expect(screen.queryByTestId("overview-tab")).not.toBeInTheDocument();
  });

  it("menampilkan 4 kelompok sebagai tab, Ringkasan aktif", () => {
    render(<AnalyticsPage />);
    const tabs = screen.getAllByRole("tab").map((t) => t.textContent);
    expect(tabs).toEqual(["Ringkasan", "Penjualan", "Produk & Stok", "Prediksi"]);
    expect(screen.getByRole("tab", { name: "Ringkasan" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Ringkasan Bisnis" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("pindah kelompok langsung membuka bagian pertamanya", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await user.click(screen.getByRole("tab", { name: "Penjualan" }));
    expect(screen.getByTestId("trends-tab")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pasar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pelanggan" })).toBeInTheDocument();
  });

  it("switches to Ringkasan Penjualan (Overview) tab on click", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await switchTo(user, "Ringkasan Penjualan");
    expect(screen.getByTestId("overview-tab")).toBeInTheDocument();
    expect(screen.queryByTestId("executive-tab")).not.toBeInTheDocument();
  });

  it("switches to Produk tab on click", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await switchTo(user, "Produk");
    expect(screen.getByTestId("products-tab")).toBeInTheDocument();
  });

  it("switches to Pasar tab on click", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await switchTo(user, "Pasar");
    expect(screen.getByTestId("markets-tab")).toBeInTheDocument();
  });

  it("switches to Tren Penjualan tab on click", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await switchTo(user, "Tren Penjualan");
    expect(screen.getByTestId("trends-tab")).toBeInTheDocument();
  });

  it("switches to Pelanggan tab on click", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await switchTo(user, "Pelanggan");
    expect(screen.getByTestId("customers-tab")).toBeInTheDocument();
  });

  it("switches to Analisis Lanjutan tab on click", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await switchTo(user, "Analisis Lanjutan");
    expect(screen.getByTestId("advanced-tab")).toBeInTheDocument();
  });

  it("switches to Persediaan tab on click", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await switchTo(user, "Persediaan");
    expect(screen.getByTestId("inventory-tab")).toBeInTheDocument();
  });

  it("switches to Prediksi Penjualan tab on click", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await switchTo(user, "Prediksi Penjualan");
    expect(screen.getByTestId("forecast-tab")).toBeInTheDocument();
  });

  it("kembali ke Ringkasan Bisnis (beranda) dari halaman lain", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await switchTo(user, "Produk");
    expect(screen.getByTestId("products-tab")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Ringkasan" }));
    expect(screen.getByTestId("executive-tab")).toBeInTheDocument();
  });

  it("hanya SATU tab konten yang tampil dalam satu waktu (tidak tumpang tindih)", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await switchTo(user, "Produk");
    expect(screen.getByTestId("products-tab")).toBeInTheDocument();
    expect(screen.queryByTestId("executive-tab")).not.toBeInTheDocument();
    expect(screen.queryByTestId("overview-tab")).not.toBeInTheDocument();
    expect(screen.queryByTestId("markets-tab")).not.toBeInTheDocument();
    expect(screen.queryByTestId("trends-tab")).not.toBeInTheDocument();
    expect(screen.queryByTestId("customers-tab")).not.toBeInTheDocument();
    expect(screen.queryByTestId("advanced-tab")).not.toBeInTheDocument();
    expect(screen.queryByTestId("inventory-tab")).not.toBeInTheDocument();
    expect(screen.queryByTestId("forecast-tab")).not.toBeInTheDocument();
  });

  it("tidak memasang menu bawah sendiri (sudah ada di kerangka aplikasi)", () => {
    render(<AnalyticsPage />);
    expect(screen.queryByTestId("bottom-nav")).toBeNull();
  });

  it("yang menempel di atas cuma judul dengan saringan dan tab, chip halaman ikut tergulir", () => {
    render(<AnalyticsPage />);
    const stuck = (el: HTMLElement) => !!el.closest(".sticky");
    expect(stuck(screen.getByTestId("filter-bar"))).toBe(true);
    expect(stuck(screen.getByRole("tablist"))).toBe(true);
    expect(stuck(screen.getByTestId("group-chips"))).toBe(false);
    expect(stuck(screen.getByRole("button", { name: "Ringkasan Penjualan" }))).toBe(false);
  });

  it("tindakan prioritas membuka bagiannya dan menggulir ke daftarnya", async () => {
    const user = userEvent.setup();
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this.id);
    };
    render(<AnalyticsPage />);
    await user.click(screen.getByRole("button", { name: "Stok menipis" }));
    expect(screen.getByRole("tab", { name: "Produk & Stok" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("inventory-tab")).toHaveTextContent("stok-kurang");
    expect(scrolled).toEqual(["stok-kurang"]);
    await switchTo(user, "Pasar");
    await switchTo(user, "Persediaan");
    expect(screen.getByTestId("inventory-tab")).toHaveTextContent("tanpa fokus");
  });

  it("tindakan yang dikerjain di halaman lain membuka halaman itu di daftarnya", async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);
    await user.click(screen.getByRole("button", { name: "Bawa ngorder" }));
    expect(setTarget).toHaveBeenCalledWith({ page: "/stok/pasar", tab: "ngorder" });
    expect(navigate).toHaveBeenCalledWith({ to: "/stok/pasar" });
    expect(screen.getByTestId("executive-tab")).toBeInTheDocument();
  });
});
