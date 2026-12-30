import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import { localDateStr } from "../../../shared/lib/localDate";

const sale = (id: string, over: object = {}) => ({
  id,
  type: "sale",
  date: "2026-12-21",
  created_at: "2026-12-21T03:15:00.000Z",
  location: "cideng",
  buyer_name: "BUDI",
  buyer_hp: "081",
  total: 150000,
  items: [{ kode: "D-01", size: "Midi", harga: 150000, qty: 1 }],
  ...over,
});
vi.mock("../../penjualan", () => ({
  useSalesReport: () => ({
    sales: [sale("s1"), sale("s2", { buyer_name: "ANI", total: 90000 })],
    loading: false,
  }),
}));
vi.mock("../../pelanggan", () => ({
  PelangganRiwayatModal: ({ pelanggan }: { pelanggan: { nama: string } }) => (
    <div data-testid="riwayat">{pelanggan.nama}</div>
  ),
}));
vi.mock("../api", () => ({
  fetchPasarHistorySales: async () => [
    sale("h1"),
    sale("h2", {
      date: "2026-12-18",
      location: "tegalgubug",
      total: 70000,
      items: [{ kode: "D-09", size: "Midi", harga: 70000, qty: 1 }],
    }),
  ],
}));

import PasarHistory from "../components/PasarHistory";
import LaporanPage from "./LaporanPage";

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

describe("Laporan on a laptop", () => {
  it("lists the buyers in a table whose rows swap the history beside it", () => {
    render(<LaporanPage />);
    fireEvent.click(screen.getByRole("tab", { name: "Pembeli" }));
    expect(screen.getByRole("row", { name: /BUDI/ })).toHaveTextContent(/081.*1.*Rp 150\.000/);
    fireEvent.click(screen.getByText("BUDI"));
    expect(screen.getByTestId("riwayat")).toHaveTextContent("BUDI");
    fireEvent.click(screen.getByText("ANI"));
    expect(screen.getByTestId("riwayat")).toHaveTextContent("ANI");
  });

  it("opens an earlier market day beside the table and swaps it", async () => {
    render(<PasarHistory today={localDateStr()} />);
    const cideng = await screen.findByRole("row", { name: /Cideng/ });
    expect(cideng).toHaveTextContent(/21 Desember 2026.*1 pcs.*Rp 150\.000/);
    fireEvent.click(cideng);
    expect(screen.getByRole("dialog", { name: "Cideng" })).toHaveTextContent("D-01");
    fireEvent.click(screen.getByRole("row", { name: /Tegalgubug/ }));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "Tegalgubug" })).toHaveTextContent("D-09");
  });
});
