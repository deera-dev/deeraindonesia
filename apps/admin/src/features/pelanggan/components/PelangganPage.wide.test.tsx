import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("../../../shared/components/GroupChips", () => ({ default: () => null }));
vi.mock("@tanstack/react-router", () => ({ useSearch: () => ({}) }));
vi.mock("@deera/shared/features/products/hooks", () => ({ useProducts: () => ({ products: [] }) }));
vi.mock("../../calon-customer", () => ({
  useCalonCustomerListQuery: () => ({ data: [] }),
  CalonCustomerList: () => <div>Daftar calon</div>,
}));
vi.mock("../hooks", () => ({
  useSalesByPelanggan: () => ({ sales: [], loading: false }),
  usePelangganList: () => ({
    loading: false,
    error: null,
    pelanggan: [
      { id: "1", nama: "Bu Ani", no_hp: "0812", alamat: "Cideng" },
      { id: "2", nama: "Pak Budi", no_hp: "", alamat: "Tegal" },
    ],
  }),
}));

const { default: PelangganPage } = await import("./PelangganPage");

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

describe("PelangganPage on a wide screen", () => {
  it("lists customers in a table with their WA button", () => {
    render(<PelangganPage />);
    const row = within(screen.getByRole("table")).getByRole("row", { name: /Bu Ani/ });
    expect(row).toHaveTextContent("0812");
    expect(row).toHaveTextContent("Cideng");
    fireEvent.click(within(row).getByRole("link", { name: "WA Bu Ani" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("another row swaps the detail beside the list, another tab closes it", () => {
    render(<PelangganPage />);
    fireEvent.click(screen.getByRole("button", { name: "Bu Ani" }));
    expect(screen.getByRole("dialog", { name: "Bu Ani" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pak Budi" }));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "Pak Budi" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Pak Budi/ })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: /Calon Pelanggan/ }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
