import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import type { RiwayatItem } from "../schema";
import { groupByDate } from "../utils";
import RiwayatTable from "./RiwayatTable";

const items = [
  {
    _id: "s1",
    _type: "sale",
    action: "retur",
    changed_at: "2026-07-04T03:30:00Z",
    buyer_name: "BUDI",
    buyer_hp: "081111",
    total: 100000,
    discount: 0,
    location: "cideng",
    items: [{ kode: "D-01", size: "Midi", qty: 2, harga: 50000 }],
    user_name: "Rara",
  },
  {
    _id: "h1",
    _type: "history",
    action: "tambah",
    category: "produk",
    changed_at: "2026-07-04T03:00:00Z",
    kode: "D-77",
    nama: null,
    snapshot: { bahan: "OSKAR" },
    before_snapshot: null,
    user_name: "Dimas",
  },
] as unknown as RiwayatItem[];

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

describe("RiwayatTable", () => {
  it("shows who, what and how much per row and swaps the open change", () => {
    render(<RiwayatTable groups={groupByDate(items)} />);
    const sale = screen.getByRole("row", { name: /BUDI/ });
    expect(sale).toHaveTextContent(/Retur.*BUDI.*081111.*Rara.*Cideng.*–Rp 100\.000/);

    fireEvent.click(sale);
    expect(screen.getByRole("dialog", { name: "BUDI" })).toHaveTextContent("Total: Rp 100.000");
    fireEvent.click(screen.getByRole("row", { name: /D-77/ }));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "D-77" })).toHaveTextContent("Bahan: OSKAR");
  });
});
