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
  it("kelompok penjahit: per kode, kartu langsung terlihat dan bisa ditutup", async () => {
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
    expect(screen.getByText("1 kode · 1 kartu · 20 pcs")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bagikan" })).toBeNull();
    expect(screen.getByText("35 hari")).toBeInTheDocument();
    await userEvent.click(screen.getByText("Gamis · HITAM"));
    expect(onRow).toHaveBeenCalledWith(card);
    await userEvent.click(screen.getByRole("button", { name: /D-07/ }));
    expect(screen.queryByText("Gamis · HITAM")).toBeNull();
  });

  it("shows the photo of each code, and an empty frame when there is none", () => {
    const { container } = render(
      <PenjahitGroupCard
        now={now}
        group={{
          key: "k1",
          nama: "Sri",
          cards: [c({ id: "1" }), c({ id: "3", kode_produk: "D-12" })],
          totalQty: 40,
        }}
        photos={new Map([["D-07", "https://foto.test/d07.jpg"]])}
        onRow={vi.fn()}
      />,
    );
    const photos = container.querySelectorAll("img");
    expect(photos).toHaveLength(1);
    expect(photos[0]!.closest("button")).toHaveTextContent("D-07");
  });

  it("Belum dibagikan: bagikan dan cetak per kode", async () => {
    const onBagikan = vi.fn();
    const onPrintAll = vi.fn();
    const d07 = [c({ id: "1" }), c({ id: "2", warna: "MERAH" })];
    const d12 = [c({ id: "3", kode_produk: "D-12" })];
    render(
      <PenjahitGroupCard
        now={now}
        group={{ key: "_", nama: "Belum dibagikan", cards: [...d07, ...d12], totalQty: 60 }}
        onRow={vi.fn()}
        onBagikan={onBagikan}
        onPrintAll={onPrintAll}
      />,
    );
    expect(screen.getByText("2 kode · 3 kartu · 60 pcs")).toBeInTheDocument();
    expect(screen.getByText("2 kartu · 40 pcs")).toBeInTheDocument();
    expect(screen.queryByText("Gamis · MERAH")).toBeNull();
    await userEvent.click(screen.getAllByRole("button", { name: "Bagikan" })[0]!);
    expect(onBagikan).toHaveBeenCalledWith(d07);
    await userEvent.click(screen.getByRole("button", { name: "Cetak semua kartu D-12" }));
    expect(onPrintAll).toHaveBeenCalledWith(d12);
  });
});
