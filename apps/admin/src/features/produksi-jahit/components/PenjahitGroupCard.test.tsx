import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import PenjahitGroupCard from "./PenjahitGroupCard";

const now = new Date("2026-12-20T00:00:00Z");
const c = (o: object) =>
  ({
    kode_produk: "D-07",
    size: "Gamis",
    warna: "HITAM",
    qty: 20,
    status: "belum_assign",
    created_at: "2026-12-19T00:00:00Z",
    ...o,
  }) as never;

describe("PenjahitGroupCard", () => {
  it("kelompok penjahit: nama, jumlah, baris kartu dengan umur", async () => {
    const onRow = vi.fn();
    const card = c({ id: "1", karyawan_id: "k1", assigned_at: "2026-11-15T00:00:00Z" });
    render(
      <PenjahitGroupCard
        now={now}
        group={{ key: "k1", nama: "Sri Wahyuni", cards: [card], totalQty: 20 }}
        onRow={onRow}
      />,
    );
    expect(screen.getByText("SW")).toBeInTheDocument();
    expect(screen.getByText("1 kartu · 20 pcs")).toBeInTheDocument();
    expect(screen.getByText("35 hari")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bagikan" })).toBeNull();
    await userEvent.click(screen.getByText("Gamis · HITAM"));
    expect(onRow).toHaveBeenCalledWith(card);
  });

  it("Belum dibagikan punya tombol Bagikan dan cetak semua", async () => {
    const onBagikan = vi.fn();
    const onPrintAll = vi.fn();
    const cards = [c({ id: "1" }), c({ id: "2", warna: "MERAH" })];
    render(
      <PenjahitGroupCard
        now={now}
        group={{ key: "_", nama: "Belum dibagikan", cards, totalQty: 40 }}
        onRow={vi.fn()}
        onBagikan={onBagikan}
        onPrintAll={onPrintAll}
      />,
    );
    expect(screen.getAllByText("1 hr")).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "Bagikan" }));
    expect(onBagikan).toHaveBeenCalledWith(cards);
    await userEvent.click(screen.getByRole("button", { name: "Cetak semua kartu (2)" }));
    expect(onPrintAll).toHaveBeenCalledWith(cards);
  });
});
