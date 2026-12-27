import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ReceiveCardModal from "./ReceiveCardModal";

const card = {
  id: "c1",
  kode_produk: "D-07-OSK",
  nama_produk: "Gamis",
  size: "Gamis",
  warna: "HITAM",
  qty: 20,
  status: "belum_assign",
  karyawan_id: "k1",
  karyawan_nama: "Sri",
} as never;
const karyawanList = [
  { id: "k1", nama: "Sri" },
  { id: "k2", nama: "Yanti" },
];

describe("ReceiveCardModal (Setor)", () => {
  it("jumlah sudah terisi dari rencana dan penjahit dari kartu", async () => {
    const onConfirm = vi.fn();
    render(
      <ReceiveCardModal
        card={card}
        karyawanList={karyawanList}
        onConfirm={onConfirm}
        onClose={vi.fn()}
        receiving={false}
      />,
    );
    expect(screen.getByLabelText("Jumlah disetor")).toHaveValue(20);
    expect(screen.getByText("Rencana 20 pcs")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Simpan setoran" }));
    expect(onConfirm).toHaveBeenCalledWith({
      cardId: "c1",
      karyawanId: "k1",
      karyawanNama: "Sri",
      qty: 20,
    });
  });

  it("tombol kurang menurunkan jumlah dan memberi tanda beda", async () => {
    const onConfirm = vi.fn();
    render(
      <ReceiveCardModal
        card={card}
        karyawanList={karyawanList}
        onConfirm={onConfirm}
        onClose={vi.fn()}
        receiving={false}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Kurangi" }));
    expect(screen.getByText("Beda dari rencana 20 pcs")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Simpan setoran" }));
    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({ qty: 19 }));
  });

  it("bisa ganti penjahit", async () => {
    const onConfirm = vi.fn();
    render(
      <ReceiveCardModal
        card={card}
        karyawanList={karyawanList}
        onConfirm={onConfirm}
        onClose={vi.fn()}
        receiving={false}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Ganti" }));
    await userEvent.click(screen.getByRole("radio", { name: "Yanti" }));
    await userEvent.click(screen.getByRole("button", { name: "Simpan setoran" }));
    expect(onConfirm).toHaveBeenCalledWith(
      expect.objectContaining({ karyawanId: "k2", karyawanNama: "Yanti" }),
    );
  });

  it("kartu belum dibagikan harus pilih penjahit dulu", async () => {
    const onConfirm = vi.fn();
    render(
      <ReceiveCardModal
        card={{ ...(card as object), karyawan_id: null, karyawan_nama: null } as never}
        karyawanList={karyawanList}
        onConfirm={onConfirm}
        onClose={vi.fn()}
        receiving={false}
      />,
    );
    expect(screen.getByRole("button", { name: "Simpan setoran" })).toBeDisabled();
    await userEvent.click(screen.getByRole("radio", { name: "Sri" }));
    expect(screen.getByRole("button", { name: "Simpan setoran" })).toBeEnabled();
  });
});
