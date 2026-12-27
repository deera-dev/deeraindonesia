import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import BagikanModal from "./BagikanModal";

const cards = [
  { id: "a", kode_produk: "D-07", size: "Gamis", warna: "HITAM", qty: 20 },
  { id: "b", kode_produk: "D-07", size: "Gamis", warna: "MERAH", qty: 10 },
] as never[];
const list = [
  { id: "k1", nama: "Sri" },
  { id: "k2", nama: "Yanti" },
];

describe("BagikanModal", () => {
  it("pilih penjahit lalu bagikan kartu yang dicentang", async () => {
    const onConfirm = vi.fn();
    render(
      <BagikanModal
        cards={cards}
        karyawanList={list}
        busy={false}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Pilih penjahit dulu" })).toBeDisabled();
    await userEvent.click(screen.getByRole("radio", { name: "Yanti" }));
    await userEvent.click(screen.getAllByRole("checkbox")[1]!);
    await userEvent.click(screen.getByRole("button", { name: "Bagikan ke Yanti" }));
    expect(onConfirm).toHaveBeenCalledWith({ cardIds: ["a"], karyawan: list[1] });
  });

  it("penjahit terakhir sudah terpilih", () => {
    render(
      <BagikanModal
        cards={[cards[0]!]}
        karyawanList={list}
        defaultKaryawanId="k1"
        busy={false}
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Bagikan ke Sri" })).toBeEnabled();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
