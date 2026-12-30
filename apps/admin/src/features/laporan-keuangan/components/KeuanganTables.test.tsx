import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import KeuanganReport from "./KeuanganReport";

const sale = (id: string, date: string, qty: number, type = "sale") => ({
  id,
  type,
  date,
  total: 150000 * qty,
  discount: 0,
  items: [{ kode: "D-01", harga: 150000, hpp: 100000, qty }],
});

afterEach(() => vi.unstubAllGlobals());

describe("KeuanganReport on a wide screen", () => {
  it("shows weeks and days as tables with the same figures as the phone", () => {
    stubScreenWidth(1440);
    const sales = [sale("a", "2026-07-06", 2), sale("b", "2026-07-14", 1, "retur")];
    render(<KeuanganReport sales={sales as never} />);
    const weeks = screen.getByRole("table", { name: "Ringkasan mingguan" });
    expect(within(weeks).getByRole("row", { name: /6 Jul/ })).toHaveTextContent(
      /1 transaksi.*300\.000.*\+.*100\.000/,
    );
    const days = screen.getByRole("table", { name: "Omset per hari" });
    expect(within(days).getByRole("row", { name: /Sel, 14 Jul/ })).toHaveTextContent(/-.*150\.000/);
  });
});
