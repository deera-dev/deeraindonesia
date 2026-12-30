import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CustomerRankingTable from "./CustomerRankingTable";

describe("CustomerRankingTable", () => {
  it("keeps the ranking order and shows every figure in its column", () => {
    const customer = (pelangganId: string, nama: string, revenue: number) => ({
      pelangganId,
      nama,
      revenue,
      profit: 2_500_000,
      qty: 120,
      jumlahTransaksi: 9,
    });
    render(
      <CustomerRankingTable
        ranking={
          [customer("1", "Bu Ani", 12_500_000), customer("2", "Pak Budi", 3_000_000)] as never
        }
      />,
    );
    const [, first, second] = screen.getAllByRole("row");
    expect(first).toHaveTextContent("1Bu AniRp 12,5 jtRp 2,5 jt1209");
    expect(second).toHaveTextContent(/^2Pak Budi/);
  });
});
