import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../hooks", () => ({ useCodeReport: vi.fn() }));

import { useCodeReport } from "../../hooks";
import CodeDetail from "./CodeDetail";

const REPORT = {
  range: { fromDate: "2026-12-01", toDate: "2026-12-30" },
  location: null,
  kpi: { totalRevenue: 46_000_000, totalProfit: 11_000_000, totalQty: 278 },
  markets: [{ location: "cideng", revenue: 46_000_000, profit: 11_000_000, qty: 278 }],
  revenueBefore: 57_500_000,
  piecesWithoutCost: 0,
  loading: false,
  error: null,
  refetch: vi.fn(),
};
const open = (over: object = {}) => {
  vi.mocked(useCodeReport).mockReturnValue({ ...REPORT, ...over } as never);
  render(<CodeDetail kode="D-046-LDN" onClose={() => {}} />);
  return screen.getByRole("dialog");
};

describe("CodeDetail", () => {
  it("laku, untung, pcs, naik turun, dan lakunya di mana", () => {
    const sheet = open();
    expect(sheet).toHaveTextContent("1–30 Des, semua tempat");
    expect(sheet).toHaveTextContent("Laku46 jtturun 20%");
    expect(sheet).toHaveTextContent("Untung11 jt");
    expect(sheet).toHaveTextContent("278 pcs");
    expect(sheet).toHaveTextContent("Cideng");
  });

  it("rugi, dan HPP yang kosong, dibilang apa adanya", () => {
    expect(
      open({ kpi: { ...REPORT.kpi, totalProfit: -2_000_000 }, piecesWithoutCost: 5 }),
    ).toHaveTextContent(/Rugi2 jt.*5 pcs belum ada HPP-nya/);
  });

  it("semua HPP kosong: untungnya belum ketahuan", () => {
    expect(open({ piecesWithoutCost: 278 })).toHaveTextContent("UntungBelum ketahuan");
  });

  it("gagal muat bisa dicoba lagi", () => {
    open({ kpi: null, error: new Error("x") });
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(REPORT.refetch).toHaveBeenCalled();
  });
});
