import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../../test/helpers/screenWidth";
import type { ProduksiBatchRow } from "../../schema";
import ProductionBatches from "./ProductionBatches";

const batch = (over: Partial<ProduksiBatchRow>): ProduksiBatchRow => ({
  id: "b1",
  batchNo: "BATCH-001",
  kodeProduk: "D-93-SWI",
  tanggalProduksi: "2026-06-01",
  totalKain: 90,
  catatan: null,
  hppPerItem: 169392,
  modal: 15245280,
  costBreakdown: { bahan: 101259, jahit: 35000, bordir: 15000, studio: 1833, lainnya: 16300 },
  hargaJualAvg: 220000,
  unitsSoldSinceProduksi: 38,
  sellThroughPct: 42.2,
  avgHargaJualRealized: 220526,
  marginRealizedPerItem: 51134,
  ...over,
});

afterEach(() => vi.unstubAllGlobals());

describe("ProductionBatches on a wide screen", () => {
  it("shows a table and swaps the opened batch beside it", () => {
    stubScreenWidth(1440);
    render(
      <ProductionBatches
        batches={[
          batch({}),
          batch({ id: "b2", kodeProduk: "D-94", hppPerItem: 0, unitsSoldSinceProduksi: 7 }),
        ]}
      />,
    );
    const row = screen.getByRole("row", { name: /D-93-SWI/ });
    expect(row).toHaveTextContent("Rp 169.392");
    expect(row).toHaveTextContent("42,2%");
    expect(screen.getByRole("row", { name: /D-94/ })).toHaveTextContent("belum ada HPP");
    fireEvent.click(row);
    expect(
      within(screen.getByRole("dialog", { name: "D-93-SWI" })).getByText("38 pcs"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "D-94" }));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(
      within(screen.getByRole("dialog", { name: "D-94" })).getByText("7 pcs"),
    ).toBeInTheDocument();
  });
});
