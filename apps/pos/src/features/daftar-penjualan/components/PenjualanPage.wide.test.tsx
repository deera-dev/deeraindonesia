import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

vi.mock("../../penjualan", () => ({
  useSalesReport: vi.fn(),
  useCreateReturs: vi.fn(),
  useDeleteSale: vi.fn(),
  useUpdateSale: vi.fn(),
}));
vi.mock("../../keep", () => ({ KeepList: () => <div data-testid="keep-list" /> }));
vi.mock("../../surat-jalan", () => ({ SuratJalanModal: () => null }));
vi.mock("../../foto-cantik", () => ({ FotoCantikModal: () => null }));
vi.mock("../../pelanggan", () => ({
  PelangganRiwayatModal: ({ pelanggan }: { pelanggan: { nama: string } }) => (
    <div data-testid="riwayat-modal">{pelanggan.nama}</div>
  ),
}));
vi.mock("../../../shared/components/Struk", () => ({
  default: ({ sale }: { sale: { id: string } }) => <div data-testid="struk">{sale.id}</div>,
}));
vi.mock("./ReturModal", () => ({
  default: ({ sale }: { sale: { id: string } }) => <div data-testid="retur-modal">{sale.id}</div>,
}));
vi.mock("./EditSaleModal", () => ({ default: () => null }));

import { useSalesReport } from "../../penjualan";
import PenjualanPage from "./PenjualanPage";

const sale = {
  id: "s1",
  type: "sale",
  date: "2026-12-25",
  created_at: "2026-12-25T03:15:00.000Z",
  location: "cideng",
  buyer_name: "BUDI",
  total: 150000,
  items: [{ kode: "D-07-OSK", size: "Midi", harga: 150000, qty: 1 }],
};
const other = {
  ...sale,
  id: "s2",
  buyer_name: "ANI",
  total: 90000,
  items: [{ kode: "D-08-SFN", size: "Midi", harga: 30000, qty: 3 }],
};

beforeEach(() => {
  stubScreenWidth(1440);
  vi.mocked(useSalesReport).mockReturnValue({
    sales: [sale, other],
    returs: [],
    loading: false,
    reload: vi.fn(),
  } as never);
});
afterEach(() => vi.unstubAllGlobals());

const rowOf = (nama: string) => screen.getByRole("row", { name: new RegExp(nama) });

describe("PenjualanPage on a laptop", () => {
  it("lists the sales in a table and swaps the open detail on another click", () => {
    render(<PenjualanPage />);
    expect(rowOf("ANI")).toHaveTextContent(/D-08-SFN.*3.*Cideng.*Rp 90\.000/);

    fireEvent.click(rowOf("BUDI"));
    expect(screen.getByRole("dialog")).toHaveTextContent("D-07-OSK");
    fireEvent.click(rowOf("ANI"));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog")).toHaveTextContent("D-08-SFN");
    expect(screen.getByRole("row", { selected: true })).toHaveTextContent("ANI");
  });

  it("starts a retur or a receipt from the row without opening the detail", () => {
    render(<PenjualanPage />);
    fireEvent.click(within(rowOf("ANI")).getByRole("button", { name: "Retur" }));
    expect(screen.getByTestId("retur-modal")).toHaveTextContent("s2");
    fireEvent.click(within(rowOf("BUDI")).getByRole("button", { name: "Struk" }));
    expect(screen.getByTestId("struk")).toHaveTextContent("s1");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the detail when the Keep tab opens or another sale replaces the buyer", () => {
    render(<PenjualanPage />);
    fireEvent.click(rowOf("BUDI"));
    fireEvent.click(screen.getByRole("button", { name: "Riwayat belanja" }));
    expect(screen.getByTestId("riwayat-modal")).toHaveTextContent("BUDI");
    fireEvent.click(rowOf("ANI"));
    expect(screen.queryByTestId("riwayat-modal")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Keep" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
